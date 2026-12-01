<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- By station, level 1: stations across station types by name or code, within
the filters; opening one drills into its series -->
<template>
  <div class="flex flex-col gap-3 border-b border-gray-250 px-4 py-3">
    <SearchField
      :model-value="text"
      :label="t('timeseries.charts.add.stationSearch')"
      data-test="station-search"
      @update:model-value="emit('search', $event)"
    />
    <BrowseFiltersBox
      :filters="filters"
      :sources="sources"
      @update="emit('filters', $event)"
    />
  </div>

  <StartState
    v-if="query == null"
    :station-types="stationTypesOf(sources)"
    @stype="emit('filters', { ...filters, stype: $event })"
  />
  <QueryStatus
    v-else-if="search.isPending.value || search.error.value != null"
    :pending="search.isPending.value"
    :error="search.error.value"
  />
  <NoResultState
    v-else-if="rows.length === 0"
    :message="noResultMessage"
    :filters="filters"
    :sources="sources"
    :searched="text != null"
    @filters="emit('filters', $event)"
    @clear-search="emit('search', undefined)"
  >
    <TimeseriesHandoff v-if="text" :text="text" @go="emit('handoff')" />
  </NoResultState>
  <TooManyState
    v-else-if="tooMany"
    :text="text ?? ''"
    :loaded="rows"
    @stype="emit('filters', { ...filters, stype: $event })"
    @handoff="emit('handoff')"
    @list="listed = true"
  />
  <template v-else>
    <p class="px-4 pt-2 text-sm text-gray-700" data-test="station-count">
      {{ countText }}
    </p>
    <ul :aria-busy="search.isFetching.value">
      <li
        v-for="station in stations"
        :key="`${station.row.stype}:${station.row.scode}`"
      >
        <button
          type="button"
          class="flex min-h-15 w-full items-center gap-2.5 border-b border-gray-250 px-4 py-2.5 text-left hover:bg-gray-50"
          data-test="station-item"
          @click="
            emit('open', { stype: station.row.stype, scode: station.row.scode })
          "
        >
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="font-semibold break-words"
              >{{ station.row.sname ?? station.row.scode }}
              <span class="font-normal text-gray-700"
                >({{ station.row.scode }})</span
              ></span
            >
            <span class="flex flex-wrap items-center gap-1.5">
              <SourceLabel
                :stype="station.row.stype"
                :source="station.source"
              />
              <StatusMarker
                v-if="station.row.sactive === false"
                kind="inactive"
              />
            </span>
          </span>
          <ChevronRight class="size-3 shrink-0" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <LoadMore
      v-if="search.hasMore.value"
      :count="PAGE_SIZE"
      :busy="search.isFetching.value"
      @more="search.loadMore"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import type { BrowseFilters, StationTarget } from './addSeriesUrlState';
import BrowseFiltersBox from './BrowseFiltersBox.vue';
import { PAGE_SIZE, stationSearchQuery } from './browseQuery';
import LoadMore from './LoadMore.vue';
import NoResultState from './NoResultState.vue';
import QueryStatus from './QueryStatus.vue';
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
  }>(),
  { text: undefined }
);

const emit = defineEmits<{
  search: [text: string | undefined];
  filters: [BrowseFilters];
  open: [StationTarget];
  handoff: [];
}>();

const { t } = useI18n();

const query = computed(() =>
  stationSearchQuery(props.text, props.filters, props.sources)
);

const search = useStationSearch(query);
const rows = search.rows;

const stations = computed(() =>
  rows.value.map((row) => ({
    row,
    source: resolveSource(props.sources, row.stype, row.sorigin),
  }))
);

// A full first page of a text search is too many to read through, until the
// person asks for the list anyway; a filter alone is a list they chose
const listed = ref(false);
watch(query, () => {
  listed.value = false;
});
const tooMany = computed(
  () =>
    props.text != null &&
    !listed.value &&
    search.hasMore.value &&
    rows.value.length <= PAGE_SIZE
);

const countText = computed(() => {
  if (search.hasMore.value) {
    return t('timeseries.charts.add.stations.loaded', {
      count: rows.value.length,
    });
  }
  return props.text == null
    ? t('timeseries.charts.add.stations.listed', rows.value.length)
    : t(
        'timeseries.charts.add.stations.match',
        { q: props.text },
        rows.value.length
      );
});

const filtered = computed(
  () => props.filters.stype != null || props.filters.distributions.length > 0
);

const noResultMessage = computed(() => {
  if (props.text == null)
    return t('timeseries.charts.add.noResult.listFiltered');
  return filtered.value
    ? t('timeseries.charts.add.noResult.stationsFiltered', { q: props.text })
    : t('timeseries.charts.add.noResult.stations', { q: props.text });
});
</script>
