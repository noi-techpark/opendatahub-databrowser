<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- On a phone the cell carries the row's station and value as well, and the
table sizes its columns to their content, so it keeps the room for them -->
<template>
  <div
    v-if="leaf"
    class="flex min-w-40 flex-col items-start gap-1 pl-3 md:min-w-0"
  >
    <div class="flex items-baseline gap-1 font-mono text-sm">
      <span aria-hidden="true">›</span>
      <span class="break-all">{{ leaf }}</span>
    </div>
    <p class="md:hidden" data-test="series-phone-summary">
      <SeriesValue :value="value" :kind="kind" :unit="unit" with-unit />
    </p>
  </div>
  <div v-else class="flex min-w-40 flex-col items-start gap-1 md:min-w-0">
    <span class="font-semibold">{{ dataType }}</span>
    <p
      v-if="stationName != null || kind != null"
      class="flex flex-wrap items-center gap-x-1 text-sm md:hidden"
      data-test="series-phone-summary"
    >
      <template v-if="stationName != null">{{ stationName }} ·</template>
      <SeriesValue :value="value" :kind="kind" :unit="unit" with-unit />
    </p>
    <span v-if="tname !== dataType" class="font-mono text-xs text-gray-700">{{
      tname
    }}</span>
    <TagCustom
      v-if="forecast"
      :text="t('viewers.timeseries.series.forecast')"
      type="blue"
      size="xs"
    />
    <button
      v-if="leafCount"
      type="button"
      class="flex items-center gap-1 text-sm font-semibold text-green-500"
      :aria-expanded="expanded"
      data-test="series-leaves-toggle"
      data-tour="series-leaves-toggle"
      @click.stop="table?.toggleLeaves(seriesKey)"
    >
      <span
        aria-hidden="true"
        class="inline-block text-xs transition-transform"
        :class="{ 'rotate-90': expanded }"
        >▸</span
      >
      {{ t('viewers.timeseries.series.leaves', { count: leafCount }) }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';
import SeriesValue from '../../../timeseries/ui/SeriesValue.vue';
import { ValueKind } from '../../../timeseries/valueKinds';
import { useSeriesTable } from '../series/seriesTableContext';

withDefaults(
  defineProps<{
    seriesKey: string;
    dataType: string;
    tname: string;
    leaf?: string;
    leafCount?: number;
    expanded?: boolean;
    forecast?: boolean;
    // On a phone the row reads in this cell alone: its station and value
    stationName?: string;
    value?: unknown;
    kind?: ValueKind;
    unit?: string;
  }>(),
  {
    leaf: undefined,
    leafCount: undefined,
    expanded: false,
    forecast: false,
    stationName: undefined,
    value: undefined,
    kind: undefined,
    unit: '',
  }
);

const { t } = useI18n();
const table = useSeriesTable();
</script>
