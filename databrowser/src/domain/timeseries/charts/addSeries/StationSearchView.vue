<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- By station, level 1: stations across station types by name or code, within
the filters; opening one drills into its series -->
<template>
  <div class="flex flex-col gap-3 border-b border-gray-250 px-4 py-3">
    <SearchField
      ref="searchField"
      :model-value="text"
      :label="t('timeseries.charts.add.stationSearch')"
      data-test="station-search"
      data-tour="station-search"
      @update:model-value="emit('search', $event)"
    />
    <BrowseFiltersBox
      :filters="filters"
      :sources="sources"
      @update="emit('filters', $event)"
    />
  </div>

  <StartState
    v-if="view === 'start'"
    :station-types="stationTypesOf(sources)"
    @stype="setStype"
  />
  <QueryStatus
    v-else-if="view === 'status'"
    :pending="!failed"
    :error="failed ? search.error.value : undefined"
    @retry="search.refetch"
  />
  <NoResultState
    v-else-if="view === 'none'"
    :message="noResultMessage"
    :filters="filters"
    :sources="sources"
    :searched="searched != null"
    @filters="emit('filters', $event)"
    @clear-search="emit('search', undefined)"
  >
    <TimeseriesHandoff v-if="searched" :text="searched" @go="emit('handoff')" />
  </NoResultState>
  <TooManyState
    v-else-if="view === 'tooMany'"
    :text="searched ?? ''"
    :loaded="rows"
    @stype="setStype"
    @handoff="emit('handoff')"
    @list="emit('list', queryKey)"
  />
  <template v-else>
    <p class="px-4 pt-2 text-sm text-gray-700" data-test="station-count">
      {{ countText }}
    </p>
    <PageOrderNote v-if="search.pageCount.value > 1" />
    <ul :aria-busy="search.isFetching.value">
      <DrillItem
        v-for="station in stations"
        :key="station.key"
        :ref="(item) => items.remember(station.key, item)"
        data-test="station-item"
        data-tour="station-item"
        :data-tour-key="station.key"
        @open="emit('open', station.target)"
      >
        <span class="font-semibold break-words"
          >{{ station.row.sname ?? station.row.scode }}
          <span class="font-normal text-gray-700"
            >({{ station.row.scode }})</span
          ></span
        >
        <span class="flex flex-wrap items-center gap-1.5">
          <SourceLabel :stype="station.row.stype" :source="station.source" />
          <StatusMarker v-if="station.row.sactive === false" kind="inactive" />
        </span>
      </DrillItem>
    </ul>
    <LoadMore
      v-if="search.hasMore.value"
      :count="PAGE_SIZE"
      :busy="search.isFetching.value"
      :error="search.isLoadMoreError.value ? search.error.value : undefined"
      @more="search.loadMore"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import type { FocusableView } from './addSeriesSession';
import {
  stationTargetKey,
  type BrowseFilters,
  type StationTarget,
} from './addSeriesUrlState';
import BrowseFiltersBox from './BrowseFiltersBox.vue';
import { PAGE_SIZE, searchText, stationSearchQuery } from './browseQuery';
import DrillItem from './DrillItem.vue';
import { useDrillItems } from './useDrillItems';
import LoadMore from './LoadMore.vue';
import NoResultState from './NoResultState.vue';
import PageOrderNote from './PageOrderNote.vue';
import QueryStatus from './QueryStatus.vue';
import { announceResult } from './resultStatus';
import SearchField from './SearchField.vue';
import {
  resolveSource,
  stationTypesOf,
  type SeriesSource,
} from './seriesSources';
import SourceLabel from './SourceLabel.vue';
import StartState from './StartState.vue';
import StatusMarker from './StatusMarker.vue';
import TimeseriesHandoff from './TimeseriesHandoff.vue';
import TooManyState from './TooManyState.vue';
import { useStationSearch } from './useAddSeriesQueries';

const props = withDefaults(
  defineProps<{
    text?: string;
    filters: BrowseFilters;
    sources: readonly SeriesSource[];
    // The queries listed in spite of too many matches, by queryKey
    listed: ReadonlySet<string>;
  }>(),
  { text: undefined }
);

const emit = defineEmits<{
  search: [text: string | undefined];
  filters: [BrowseFilters];
  open: [StationTarget];
  handoff: [];
  list: [queryKey: string];
}>();

const { t } = useI18n();

const query = computed(() =>
  stationSearchQuery(props.text, props.filters, props.sources)
);
const queryKey = computed(() => JSON.stringify(query.value ?? null));

// A text too short to search is no search, even with a station type to list
const searched = computed(() => searchText(props.text));

const search = useStationSearch(query);
const rows = search.rows;

const stations = computed(() =>
  rows.value.map((row) => {
    const target = { stype: row.stype, scode: row.scode };
    return {
      row,
      target,
      key: stationTargetKey(target),
      source: resolveSource(props.sources, row),
    };
  })
);

// A full first page of a text search is too many to read through, until the
// person asks for the list anyway; a filter alone is a list they chose
const tooMany = computed(
  () =>
    searched.value != null &&
    !props.listed.has(queryKey.value) &&
    search.hasMore.value &&
    rows.value.length <= PAGE_SIZE
);

// A page after the first that fails leaves the pages before it in view
const failed = computed(
  () => search.error.value != null && !search.isLoadMoreError.value
);

// While a new search runs the rows are the last one's: nothing is said of
// them but that the new one loads
const view = computed(() => {
  if (query.value == null) return 'start';
  if (search.isPending.value || search.isPlaceholder.value || failed.value)
    return 'status';
  if (rows.value.length === 0) return 'none';
  return tooMany.value ? 'tooMany' : 'list';
});

const countText = computed(() => {
  if (search.hasMore.value) {
    return t('timeseries.charts.add.stations.loaded', {
      count: rows.value.length,
    });
  }
  return searched.value == null
    ? t('timeseries.charts.add.stations.listed', rows.value.length)
    : t(
        'timeseries.charts.add.stations.match',
        { q: searched.value },
        rows.value.length
      );
});

const filtered = computed(
  () => props.filters.stype != null || props.filters.catalogDatasets.length > 0
);

const noResultMessage = computed(() => {
  if (searched.value == null)
    return t('timeseries.charts.add.noResult.listFiltered');
  return filtered.value
    ? t('timeseries.charts.add.noResult.stationsFiltered', {
        q: searched.value,
      })
    : t('timeseries.charts.add.noResult.stations', { q: searched.value });
});

const statusText = computed(() => {
  switch (view.value) {
    case 'start':
      return '';
    case 'status':
      return failed.value ? '' : t('timeseries.charts.add.loading');
    case 'none':
      return noResultMessage.value;
    case 'tooMany':
      return t('timeseries.charts.add.tooMany.title', {
        count: rows.value.length,
        q: searched.value,
      });
    default:
      return countText.value;
  }
});
announceResult(statusText);

const setStype = (stype: string) =>
  emit('filters', { ...props.filters, stype });

const items = useDrillItems();
const searchField = useTemplateRef<{ focus: () => void }>('searchField');

defineExpose<FocusableView>({
  focusEntry: async (key, options) => {
    const found = key != null && (await items.focus(key, options));
    if (!found) searchField.value?.focus();
  },
});
</script>
