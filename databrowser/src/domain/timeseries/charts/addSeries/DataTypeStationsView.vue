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
    :pending="stations.error.value == null"
    :error="stations.error.value"
    @retry="stations.refetch"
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
    <div :aria-busy="stations.isFetching.value">
      <SeriesGroup
        v-for="group in groups"
        :key="group.stype"
        :stype="group.stype"
        :type-label="tname"
        :series="group.series"
        :selectable="list.selectable(group.series)"
        :selected="selection.keys.value"
        :complete="!stations.hasMore.value"
        :is-shown="list.isShown"
        @select="selection.setMany"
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
      @more="stations.loadMore"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, nextTick, toRef, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import type { FocusableView } from './addSeriesSession';
import type { BrowseFilters } from './addSeriesUrlState';
import { dataTypeStationsQuery, SERIES_PAGE_SIZE } from './browseQuery';
import DrillCrumb from './DrillCrumb.vue';
import LoadMore from './LoadMore.vue';
import NoResultState from './NoResultState.vue';
import { groupByStationType, pickableSeriesOf } from './pickableSeries';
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
}>();

// Pages read by themselves while none holds a fresh series, before the next
// is left to a click: 5,000 series, about 900 KB
const FRESH_FILL_PAGES = 5;

const { t } = useI18n();

const { entries } = useDataTypeEntries();
const entry = computed(() =>
  entries.value.find((e) => e.tname === props.tname)
);
const title = computed(() =>
  entry.value?.unit ? `${props.tname} (${entry.value.unit})` : props.tname
);

const query = computed(() =>
  dataTypeStationsQuery(
    props.tname,
    props.stationFilter,
    props.filters,
    props.sources
  )
);
const stations = useDataTypeStations(query);

const series = computed(() =>
  pickableSeriesOf(stations.rows.value, props.sources, props.now)
);

const list = useSelectableList(
  series,
  toRef(props, 'filters'),
  toRef(props, 'shownSeriesKeys'),
  props.selection
);
const groups = computed(() => groupByStationType(list.visible.value));
const allSelectable = computed(() => list.selectable(list.visible.value));

// The API sends the stations long silent first and cannot order by time, so
// a page of stale series alone is followed by the next, with or without
// Fresh only: the list then opens on fresh series, or on none at all
const filling = useFillPages(
  stations,
  computed(() => series.value.every((s) => s.freshness.stale)),
  FRESH_FILL_PAGES
);

// While a new query runs, or no fresh series is read yet, the rows say
// nothing of what will be found
const view = computed(() => {
  if (
    stations.isPending.value ||
    stations.isPlaceholder.value ||
    stations.error.value != null ||
    filling.value
  )
    return 'status';
  return series.value.length === 0 ? 'none' : 'list';
});

// A station may carry the data type in several periods, so the series
// outnumber the stations
const stationCount = computed(
  () =>
    new Set(series.value.map((s) => `${s.info.ref.stype}:${s.info.ref.scode}`))
      .size
);

const countText = computed(() => {
  if (view.value === 'status') return t('timeseries.charts.add.loading');
  return stations.hasMore.value
    ? t('timeseries.charts.add.typeStations.summary', stationCount.value)
    : t('timeseries.charts.add.station.series', series.value.length);
});

const summaryText = computed(() =>
  [entry.value?.description, countText.value].filter(Boolean).join(' · ')
);

announceResult(
  computed(() => {
    if (stations.error.value != null) return '';
    return view.value === 'none'
      ? t('timeseries.charts.add.noResult.typeStations')
      : countText.value;
  })
);

const setFilter = (name: 'freshOnly' | 'showInactive', on: boolean) =>
  emit('filters', { ...props.filters, [name]: on });

const heading = useTemplateRef<HTMLElement>('heading');

defineExpose<FocusableView>({
  focusEntry: async () => {
    await nextTick();
    heading.value?.focus();
  },
});
</script>
