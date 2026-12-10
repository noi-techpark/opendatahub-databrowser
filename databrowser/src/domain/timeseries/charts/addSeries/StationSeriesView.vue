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
  <div
    class="flex flex-col gap-2.5 border-b border-gray-250 px-4 py-3"
    data-test="station-summary"
  >
    <div>
      <h3
        ref="heading"
        tabindex="-1"
        class="text-lg font-semibold break-words outline-none"
        data-test="drill-heading"
      >
        {{ stationName }}
        <span class="font-normal text-gray-700">({{ station.scode }})</span>
      </h3>
      <template v-if="loaded">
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
            t('timeseries.charts.add.station.dataset', {
              title: source.title,
            })
          }}
        </p>
      </template>
    </div>
    <template v-if="loaded">
      <CheckboxCustom
        :model-value="filters.freshOnly"
        :label="t('timeseries.charts.add.filters.freshOnly')"
        data-test="drill-fresh"
        @update:model-value="setFreshOnly"
      />
      <SelectionToolbar
        :selected="list.selectedCount.value"
        :count="list.visible.value.length"
        @clear="selection.setMany(list.visible.value, false)"
      >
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
      </SelectionToolbar>
    </template>
  </div>
  <QueryStatus
    v-if="!loaded"
    :pending="result.isPending.value"
    :error="result.error.value"
    @retry="result.refetch"
  />
  <template v-else>
    <p v-if="series.length === 0" class="px-4 py-3 text-sm text-gray-700">
      {{ t('timeseries.charts.add.station.notFound') }}
    </p>
    <fieldset v-else class="min-w-0">
      <legend class="sr-only">
        {{
          t('timeseries.charts.add.station.legend', { station: stationName })
        }}
      </legend>
      <ul :ref="rows.list">
        <SeriesRow
          v-for="item in rows.shown.value"
          :key="item.key"
          :series="item"
          :checked="list.isSelected(item)"
          :shown="list.isShown(item)"
          @toggle="selection.toggle(item, $event)"
        >
          <span class="font-semibold break-words">{{ seriesName(item) }}</span>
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
      <MoreRowsButton
        v-if="rows.next.value > 0"
        data-test="station-more"
        @click="rows.showMore"
      >
        {{ t('timeseries.charts.add.showMore', { count: rows.next.value }) }}
      </MoreRowsButton>
    </fieldset>
    <p
      v-if="leavesCut"
      class="px-4 py-2 text-sm text-gray-700"
      data-test="leaves-cut"
    >
      {{ t('timeseries.charts.add.station.leavesCut', { max: MAX_LEAVES }) }}
    </p>
    <StaleHiddenNote
      :count="list.hiddenStale.value"
      @show="setFreshOnly(false)"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, nextTick, toRef, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import { usePeriodText } from '../../ui/usePeriodText';
import { defaultLeafLimits } from '../../valueKinds';
import type { FocusableView } from './addSeriesSession';
import {
  stationTargetKey,
  type BrowseFilters,
  type StationTarget,
} from './addSeriesUrlState';
import DrillCrumb from './DrillCrumb.vue';
import MoreRowsButton from './MoreRowsButton.vue';
import {
  pickableSeriesOf,
  sortStationSeries,
  type PickableSeries,
} from './pickableSeries';
import QueryStatus from './QueryStatus.vue';
import { announceResult } from './resultStatus';
import SelectionToolbar from './SelectionToolbar.vue';
import SeriesRow from './SeriesRow.vue';
import { resolveSource, type SeriesSource } from './seriesSources';
import SourceLabel from './SourceLabel.vue';
import StaleHiddenNote from './StaleHiddenNote.vue';
import StatusMarker from './StatusMarker.vue';
import ToolButton from './ToolButton.vue';
import { useStationSeries } from './useAddSeriesQueries';
import { useRowSteps } from './useRowSteps';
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
const loaded = computed(() => result.data.value != null);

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
  first.value == null
    ? undefined
    : resolveSource(props.sources, {
        stype: props.station.stype,
        scode: props.station.scode,
        sorigin: first.value.origin,
        sactive: first.value.stationActive,
      })
);

const list = useSelectableList(
  series,
  toRef(props, 'filters'),
  toRef(props, 'shownSeriesKeys'),
  props.selection
);
const allSelectable = computed(() => list.selectable(list.visible.value));

// A station with JSON series may list hundreds of leaves
const rows = useRowSteps(list.visible);
watch(
  () => stationTargetKey(props.station),
  () => rows.reset()
);
const MAX_LEAVES = defaultLeafLimits.maxLeaves;
const leavesCut = computed(() => series.value.some((s) => s.leavesCut));
const freshSelectable = computed(() =>
  allSelectable.value.filter((s) => !s.freshness.stale)
);

// A leaf of a JSON series is named by its path, any other by its data type
const seriesName = (item: PickableSeries) =>
  item.info.ref.leaf ? item.info.label : item.info.ref.tname;

const setFreshOnly = (freshOnly: boolean) =>
  emit('filters', { ...props.filters, freshOnly });

announceResult(
  computed(() => {
    if (result.isPending.value) return t('timeseries.charts.add.loading');
    if (!loaded.value) return '';
    return t('timeseries.charts.add.station.series', series.value.length);
  })
);

const heading = useTemplateRef<HTMLElement>('heading');

defineExpose<FocusableView>({
  focusEntry: async (_key, options) => {
    await nextTick();
    heading.value?.focus(options);
  },
});
</script>
