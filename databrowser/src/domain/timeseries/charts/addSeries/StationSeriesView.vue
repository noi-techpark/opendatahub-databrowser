<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- By station, level 2: every series of one station, to tick one by one, all
fresh ones, or all -->
<template>
  <DrillCrumb
    :level="t('timeseries.charts.add.byStation')"
    :current="`${stationName} (${station.scode})`"
    @back="emit('back')"
  />
  <QueryStatus
    v-if="result.isPending.value || result.error.value != null"
    :pending="result.isPending.value"
    :error="result.error.value"
  />
  <template v-else>
    <div
      class="flex flex-col gap-2.5 border-b border-gray-250 px-4 py-3"
      data-test="station-summary"
    >
      <div>
        <h3 class="text-lg font-semibold break-words">
          {{ stationName }}
          <span class="font-normal text-gray-700">({{ station.scode }})</span>
        </h3>
        <p class="flex flex-wrap items-center gap-1.5 text-sm">
          <SourceLabel :stype="station.stype" :source="source" />
          <StatusMarker v-if="inactive" kind="inactive" />
          <span
            >·
            {{ t('timeseries.charts.add.station.series', series.length) }}</span
          >
        </p>
        <p v-if="source != null" class="text-sm text-gray-700">
          {{
            t('timeseries.charts.add.station.distribution', {
              title: source.title,
            })
          }}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <ToolButton
          :disabled="freshSelectable.length === 0"
          data-test="select-fresh"
          @click="selection.setMany(freshSelectable, true)"
        >
          {{
            t('timeseries.charts.add.station.selectFresh', {
              count: freshSelectable.length,
            })
          }}
        </ToolButton>
        <ToolButton
          :disabled="allSelectable.length === 0"
          data-test="select-all"
          @click="selection.setMany(allSelectable, true)"
        >
          {{
            t('timeseries.charts.add.station.selectAll', {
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
    <p v-if="series.length === 0" class="px-4 py-3 text-sm text-gray-700">
      {{ t('timeseries.charts.add.station.notFound') }}
    </p>
    <fieldset v-else>
      <legend class="sr-only">
        {{
          t('timeseries.charts.add.station.legend', { station: stationName })
        }}
      </legend>
      <ul>
        <SeriesRow
          v-for="item in list.visible.value"
          :key="item.key"
          :series="item"
          :checked="list.isSelected(item)"
          :shown="list.isShown(item)"
          @toggle="selection.toggle(item, $event)"
        >
          <span class="font-semibold break-words">{{
            item.info.ref.leaf ? item.info.label : item.info.ref.tname
          }}</span>
          <span v-if="item.info.unit" class="text-gray-700">
            ({{ item.info.unit }})</span
          >
          <span class="block text-xs text-gray-700"
            >{{
              t('timeseries.charts.every', {
                period: periodText(item.info.ref.mperiod),
              })
            }}
            <template v-if="item.info.dataType !== item.info.ref.tname"
              >· {{ item.info.dataType }}</template
            ></span
          >
        </SeriesRow>
      </ul>
    </fieldset>
    <StaleHiddenNote
      :count="list.hiddenStale.value"
      @show="emit('filters', { ...filters, freshOnly: false })"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePeriodText } from '../../ui/usePeriodText';
import type { BrowseFilters, StationTarget } from './addSeriesUrlState';
import DrillCrumb from './DrillCrumb.vue';
import { pickableSeriesOf, sortStationSeries } from './pickableSeries';
import QueryStatus from './QueryStatus.vue';
import SeriesRow from './SeriesRow.vue';
import { resolveSource, type SeriesSource } from './seriesSources';
import SourceLabel from './SourceLabel.vue';
import StaleHiddenNote from './StaleHiddenNote.vue';
import StatusMarker from './StatusMarker.vue';
import ToolButton from './ToolButton.vue';
import { useStationSeries } from './useAddSeriesQueries';
import { useSelectableList } from './useSelectableList';
import type { SeriesSelection } from './useSeriesSelection';

const props = defineProps<{
  station: StationTarget;
  filters: BrowseFilters;
  sources: readonly SeriesSource[];
  now: number;
  shownSeriesKeys: ReadonlySet<string>;
  selection: SeriesSelection;
}>();

const emit = defineEmits<{ filters: [BrowseFilters]; back: [] }>();

const { t } = useI18n();
const periodText = usePeriodText();

const result = useStationSeries(toRef(props, 'station'));

const series = computed(() =>
  sortStationSeries(
    pickableSeriesOf(result.data.value ?? [], props.sources, props.now)
  )
);
const first = computed(() => result.data.value?.[0]);
const stationName = computed(
  () => first.value?.stationName ?? props.station.scode
);
const inactive = computed(() => first.value?.stationActive === false);
const source = computed(() =>
  resolveSource(props.sources, props.station.stype, first.value?.origin)
);

const list = useSelectableList(
  series,
  toRef(props, 'filters'),
  toRef(props, 'shownSeriesKeys'),
  props.selection
);
const allSelectable = computed(() => list.selectable(list.visible.value));
const freshSelectable = computed(() =>
  allSelectable.value.filter((s) => !s.freshness.stale)
);
</script>
