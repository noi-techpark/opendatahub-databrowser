<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- By timeseries, level 2: the stations with a series of one data type,
page by page, grouped by station type -->
<template>
  <DrillCrumb
    :level="t('timeseries.charts.add.byTimeseries')"
    :current="title"
    @back="emit('back')"
  />
  <div
    class="flex flex-col gap-2.5 border-b border-gray-250 px-4 py-3"
    data-test="type-summary"
  >
    <div>
      <h3
        ref="heading"
        tabindex="-1"
        class="text-lg font-semibold break-words outline-none"
        data-test="drill-heading"
      >
        {{ tname }}
        <span v-if="entry?.unit" class="font-normal text-gray-700"
          >({{ entry.unit }})</span
        >
      </h3>
      <p class="text-sm text-gray-700" data-test="type-summary-text">
        {{ summaryText }}
      </p>
    </div>
    <CheckboxCustom
      :model-value="filters.freshOnly"
      :label="t('timeseries.charts.add.filters.freshOnly')"
      data-test="drill-fresh"
      @update:model-value="setFilter('freshOnly', $event)"
    />
    <CheckboxCustom
      :model-value="filters.showInactive"
      :label="t('timeseries.charts.add.filters.showInactive')"
      data-test="type-inactive"
      @update:model-value="setFilter('showInactive', $event)"
    />
    <SearchField
      :model-value="stationFilter"
      :label="t('timeseries.charts.add.stationFilter')"
      data-test="type-station-filter"
      data-tour="type-station-filter"
      @update:model-value="emit('stationFilter', $event)"
    />
    <SelectionToolbar
      :selected="list.selectedCount.value"
      :count="list.visible.value.length"
      @clear="selection.setMany(list.visible.value, false)"
    >
      <ToolButton
        :disabled="allSelectable.length === 0"
        data-test="select-shown"
        @click="selection.setMany(allSelectable, true)"
      >
        {{
          t('timeseries.charts.add.typeStations.selectShown', {
            count: allSelectable.length,
          })
        }}
      </ToolButton>
    </SelectionToolbar>
  </div>

  <QueryStatus
    v-if="view === 'status'"
    :pending="failure == null"
    :error="failure"
    @retry="retry"
  />
  <NoResultState
    v-else-if="view === 'none'"
    :message="t('timeseries.charts.add.noResult.typeStations')"
    :filters="filters"
    :sources="sources"
    :searched="stationFilter != null"
    @filters="emit('filters', $event)"
    @clear-search="emit('stationFilter', undefined)"
  />
  <template v-else>
    <PageOrderNote v-if="stations.pageCount.value > 1" />
    <p
      v-if="seeking"
      class="px-4 py-3 text-sm text-gray-700"
      data-test="fill-progress"
    >
      {{ progressText }}
    </p>
    <div :aria-busy="stations.isFetching.value">
      <SeriesGroup
        v-for="group in groups"
        :key="`${group.stype}|${stations.key.value}`"
        :ref="(g) => rememberGroup(group.stype, g)"
        :stype="group.stype"
        :type-label="tname"
        :series="group.series"
        :selectable="list.selectable(group.series)"
        :selected="selection.keys.value"
        :complete="!stations.hasMore.value"
        :is-shown="list.isShown"
        @select="selection.setMany"
        @parts="openStation"
      />
    </div>
    <StaleHiddenNote
      :count="list.hiddenStale.value"
      @show="setFilter('freshOnly', false)"
    />
    <LoadMore
      v-if="stations.hasMore.value"
      :count="SERIES_PAGE_SIZE"
      :busy="stations.isFetching.value"
      :error="stations.isLoadMoreError.value ? stations.error.value : undefined"
      @more="stations.loadMore"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, nextTick, toRef, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import type { FocusableView } from './addSeriesSession';
import type { BrowseFilters, StationTarget } from './addSeriesUrlState';
import { dataTypeStationsQuery, SERIES_PAGE_SIZE } from './browseQuery';
import DrillCrumb from './DrillCrumb.vue';
import LoadMore from './LoadMore.vue';
import NoResultState from './NoResultState.vue';
import {
  groupByStationType,
  pickableSeriesOf,
  wholeJsonSeriesOf,
  type PickableSeries,
} from './pickableSeries';
import PageOrderNote from './PageOrderNote.vue';
import QueryStatus from './QueryStatus.vue';
import { announceResult } from './resultStatus';
import SearchField from './SearchField.vue';
import SelectionToolbar from './SelectionToolbar.vue';
import SeriesGroup from './SeriesGroup.vue';
import type { SeriesSource } from './seriesSources';
import StaleHiddenNote from './StaleHiddenNote.vue';
import ToolButton from './ToolButton.vue';
import {
  useDataTypeEntries,
  useDataTypeStations,
  useFillPages,
  useValueKind,
} from './useAddSeriesQueries';
import { useSelectableList } from './useSelectableList';
import type { SeriesSelection } from './useSeriesSelection';

const props = withDefaults(
  defineProps<{
    tname: string;
    stationFilter?: string;
    filters: BrowseFilters;
    sources: readonly SeriesSource[];
    now: number;
    shownSeriesKeys: ReadonlySet<string>;
    selection: SeriesSelection;
  }>(),
  { stationFilter: undefined }
);

const emit = defineEmits<{
  filters: [BrowseFilters];
  stationFilter: [text: string | undefined];
  back: [];
  openStation: [StationTarget, seriesKey: string, button: HTMLElement];
}>();

// Pages read by themselves before the next waits for a click: 3000 series,
// at most about 1.3 MB uncompressed and 95 KB gzipped (sizes as in
// browseQuery)
const FILL_PAGES = 3;

const { t, n } = useI18n();

const { entries } = useDataTypeEntries();
const entry = computed(() =>
  entries.value.find((e) => e.tname === props.tname)
);
const title = computed(() =>
  entry.value?.unit ? `${props.tname} (${entry.value.unit})` : props.tname
);

// The kind of the values decides the fields of every page
const kind = useValueKind(toRef(props, 'tname'));
const query = computed(() =>
  kind.holdsJson.value == null
    ? undefined
    : dataTypeStationsQuery(
        props.tname,
        props.stationFilter,
        props.filters,
        props.sources,
        kind.holdsJson.value
      )
);
const stations = useDataTypeStations(query);

// A JSON series is listed whole, read without its value; its parts are
// chosen in its station
const series = computed(() =>
  (kind.holdsJson.value ? wholeJsonSeriesOf : pickableSeriesOf)(
    stations.rows.value,
    props.sources,
    props.now
  )
);

const list = useSelectableList(
  series,
  toRef(props, 'filters'),
  toRef(props, 'shownSeriesKeys'),
  props.selection
);
const groups = computed(() => groupByStationType(list.visible.value));
const allSelectable = computed(() => list.selectable(list.visible.value));

const anyFresh = computed(() => series.value.some((s) => !s.freshness.stale));

// The API sends the stations long silent first and cannot order by time,
// so further pages follow while none read is fresh. Once a query has a fresh
// series the reading stops for it, even when that series later ages past a
// day
const filling = useFillPages(
  stations,
  computed(() => !anyFresh.value),
  FILL_PAGES
);
// Reading on for a fresh series, with none found yet
const seeking = computed(() => filling.value && !anyFresh.value);
const progressText = computed(() =>
  t('timeseries.charts.add.fill.progress', {
    count: n(stations.rows.value.length),
  })
);

// A page after the first that fails leaves the pages before it in view
const failed = computed(
  () => stations.error.value != null && !stations.isLoadMoreError.value
);
const failure = computed(() =>
  kind.error.value != null
    ? kind.error.value
    : failed.value
      ? stations.error.value
      : undefined
);
const retry = () =>
  kind.error.value != null ? kind.refetch() : stations.refetch();

// While a new query runs the rows are the last one's and say nothing
const view = computed(() => {
  if (
    kind.isPending.value ||
    failure.value != null ||
    stations.isPending.value ||
    stations.isPlaceholder.value
  )
    return 'status';
  return stations.rows.value.length === 0 ? 'none' : 'list';
});

const stationsOf = (rows: readonly PickableSeries[]) =>
  new Set(rows.map((s) => `${s.info.ref.stype}:${s.info.ref.scode}`)).size;

// A station may carry the data type in several periods, so the series
// outnumber the stations; under Fresh only the count is of the fresh ones
const countText = computed(() => {
  if (view.value === 'status') {
    return failure.value == null ? t('timeseries.charts.add.loading') : '';
  }
  const shown = list.visible.value;
  if (stations.hasMore.value) {
    return props.filters.freshOnly
      ? t('timeseries.charts.add.typeStations.freshOfLoaded', {
          fresh: stationsOf(shown),
          count: stationsOf(series.value),
        })
      : t(
          'timeseries.charts.add.typeStations.summary',
          stationsOf(series.value)
        );
  }
  return props.filters.freshOnly
    ? t('timeseries.charts.add.typeStations.freshOf', {
        fresh: shown.length,
        count: series.value.length,
      })
    : t('timeseries.charts.add.station.series', series.value.length);
});

const summaryText = computed(() =>
  [entry.value?.description, countText.value].filter(Boolean).join(' · ')
);

// Said once while reading on, not at every page
announceResult(
  computed(() => {
    if (failure.value != null) return '';
    if (seeking.value) return t('timeseries.charts.add.fill.searching');
    return view.value === 'none'
      ? t('timeseries.charts.add.noResult.typeStations')
      : countText.value;
  })
);

const openStation = (series: PickableSeries, button: HTMLElement) =>
  emit(
    'openStation',
    { stype: series.info.ref.stype, scode: series.info.ref.scode },
    series.key,
    button
  );

interface GroupView {
  reveal: (key: string, options?: FocusOptions) => Promise<boolean>;
}
const groupViews = new Map<string, GroupView>();
// For a function ref, called with null when the group goes
const rememberGroup = (stype: string, group: unknown) => {
  if (group == null) groupViews.delete(stype);
  else groupViews.set(stype, group as GroupView);
};

const setFilter = (name: 'freshOnly' | 'showInactive', on: boolean) =>
  emit('filters', { ...props.filters, [name]: on });

const heading = useTemplateRef<HTMLElement>('heading');

// The series a station was opened from, at its row, else the heading
defineExpose<FocusableView>({
  focusEntry: async (key, options) => {
    await nextTick();
    const opened = series.value.find((s) => s.key === key);
    const group = opened && groupViews.get(opened.info.ref.stype);
    if (key != null && (await group?.reveal(key, options))) return;
    heading.value?.focus(options);
  },
});
</script>
