<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One series to tick: the slot names it, the right side gives its last value,
when it came and the markers. A series already on a chart is shown ticked and
locked; one that cannot be placed cannot be ticked. A JSON series listed whole
offers to choose its parts in its station instead -->
<template>
  <li
    tabindex="-1"
    class="border-b border-gray-250 outline-none focus-visible:ring-2 focus-visible:ring-green-500"
    :class="{
      'bg-hint-info-secondary': checked,
      'text-gray-700': series.freshness.stale,
    }"
    data-test="series-row"
    data-tour="add-row"
    :data-tour-key="series.key"
  >
    <component
      :is="series.partsInStation ? 'div' : 'label'"
      class="flex items-start gap-3 px-4 py-2"
      :class="selectable ? 'cursor-pointer hover:bg-gray-50' : 'cursor-default'"
    >
      <input
        v-if="!series.partsInStation"
        type="checkbox"
        class="mt-0.5 size-5 shrink-0 cursor-pointer rounded-sm border-gray-600 text-green-500 disabled:cursor-default disabled:opacity-50"
        :checked="checked || shown"
        :disabled="!selectable"
        data-test="series-row-checkbox"
        data-tour="series-row-checkbox"
        @change="emit('toggle', ($event.target as HTMLInputElement).checked)"
      />
      <span class="min-w-0 flex-1 text-sm leading-snug"><slot /></span>
      <span
        class="flex max-w-[45%] shrink-0 flex-col items-end gap-0.5 text-right text-sm"
      >
        <button
          v-if="series.partsInStation"
          type="button"
          class="font-semibold text-green-500 underline"
          data-test="series-row-parts"
          data-tour="series-row-parts"
          @click="chooseParts"
        >
          {{ t('timeseries.charts.add.chooseParts') }}
        </button>
        <SeriesValue
          v-else
          :value="series.info.value"
          :kind="series.info.kind"
          :unit="series.info.unit"
          with-unit
          :class="{ 'font-semibold': !series.freshness.stale }"
        />
        <FreshnessTime :freshness="series.freshness" />
        <span class="flex flex-wrap justify-end gap-1">
          <TagCustom
            v-if="shown"
            :text="t('timeseries.charts.add.shown')"
            type="green"
            size="xs"
          />
          <StatusMarker v-if="series.info.forecast" kind="forecast" />
          <StatusMarker v-if="series.freshness.stale" kind="stale" />
          <StatusMarker v-if="!series.active" kind="inactive" />
        </span>
      </span>
    </component>
  </li>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';
import SeriesValue from '../../ui/SeriesValue.vue';
import FreshnessTime from './FreshnessTime.vue';
import type { PickableSeries } from './pickableSeries';
import StatusMarker from './StatusMarker.vue';

const props = defineProps<{
  series: PickableSeries;
  checked: boolean;
  shown: boolean;
}>();

const emit = defineEmits<{
  toggle: [on: boolean];
  parts: [button: HTMLElement];
}>();

// The button goes with the event, so the list can come back to its place
const chooseParts = (event: MouseEvent) =>
  emit('parts', event.currentTarget as HTMLElement);

const { t } = useI18n();

const selectable = computed(() => props.series.placed != null && !props.shown);
</script>
