<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- By timeseries, level 2: the stations with a series of one data type,
page by page, grouped by station type -->
<template>
  <DrillCrumb
    :level="t('timeseries.charts.add.byTimeseries')"
    :current="entry?.unit ? `${tname} (${entry.unit})` : tname"
    @back="emit('back')"
  />
  <div
    class="flex flex-col gap-2.5 border-b border-gray-250 px-4 py-3"
    data-test="type-summary"
  >
    <div>
      <h3 class="text-lg font-semibold break-words">
        {{ tname }}
        <span v-if="entry?.unit" class="font-normal text-gray-700"
          >({{ entry.unit }})</span
        >
      </h3>
      <p class="text-sm text-gray-700">
        {{ [entry?.description, countText].filter(Boolean).join(' · ') }}
      </p>
    </div>
    <CheckboxCustom
      :model-value="filters.showInactive"
      :label="t('timeseries.charts.add.filters.showInactive')"
      data-test="type-inactive"
      @update:model-value="
        emit('filters', { ...filters, showInactive: $event })
      "
    />
    <SearchField
      :model-value="stationFilter"
      :label="t('timeseries.charts.add.stationFilter')"
      data-test="type-station-filter"
      @update:model-value="emit('stationFilter', $event)"
    />
    <div class="flex flex-wrap items-center gap-2">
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
      <ToolButton
        :disabled="list.selectedCount.value === 0"
        @click="selection.setMany(list.visible.value, false)"
      >
        {{ t('timeseries.charts.add.clear') }}
      </ToolButton>
      <span class="ml-auto text-xs text-gray-700">{{
        t('timeseries.charts.add.selectedOf', {
          selected: list.selectedCount.value,
          count: list.visible.value.length,
        })
      }}</span>
    </div>
  </div>

  <QueryStatus
    v-if="stations.isPending.value || stations.error.value != null"
    :pending="stations.isPending.value"
    :error="stations.error.value"
  />
  <NoResultState
    v-else-if="series.length === 0"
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
      @show="emit('filters', { ...filters, freshOnly: false })"
    />
    <LoadMore
      v-if="stations.hasMore.value"
      :count="PAGE_SIZE"
      :busy="stations.isFetching.value"
      @more="stations.loadMore"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import type { BrowseFilters } from './addSeriesUrlState';
import { dataTypeStationsQuery, PAGE_SIZE } from './browseQuery';
import DrillCrumb from './DrillCrumb.vue';
import LoadMore from './LoadMore.vue';
import NoResultState from './NoResultState.vue';
import { groupByStationType, pickableSeriesOf } from './pickableSeries';
import QueryStatus from './QueryStatus.vue';
import SearchField from './SearchField.vue';
import SeriesGroup from './SeriesGroup.vue';
import type { SeriesSource } from './seriesSources';
import StaleHiddenNote from './StaleHiddenNote.vue';
import ToolButton from './ToolButton.vue';
import { useDataTypeEntries, useDataTypeStations } from './useAddSeriesQueries';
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

const { t } = useI18n();

const { entries } = useDataTypeEntries();
const entry = computed(() =>
  entries.value.find((e) => e.tname === props.tname)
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

const countText = computed(() =>
  stations.hasMore.value
    ? t('timeseries.charts.add.typeStations.summary', series.value.length)
    : t('timeseries.charts.add.station.series', series.value.length)
);
</script>
