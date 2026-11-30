<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- An entry that does not fit a line wraps, its name first: nothing is cut
and nothing runs past the chart's edge -->
<template>
  <div class="flex min-w-0 flex-col gap-1 text-sm">
    <ul class="flex flex-wrap gap-x-4 gap-y-1" data-test="chart-legend">
      <li
        v-for="entry in entries"
        :key="entry.key"
        class="flex max-w-full min-w-0 flex-wrap items-center gap-x-1.5"
        :title="entry.text.title"
        data-test="chart-legend-item"
      >
        <ChartSwatch :entry="entry" />
        <b class="min-w-0 font-semibold wrap-break-word">{{
          entry.text.label
        }}</b>
        <span
          v-if="entry.text.detail"
          class="min-w-0 wrap-break-word text-gray-700"
          data-test="chart-legend-detail"
          >· {{ entry.text.detail }}</span
        >
        <span
          v-if="entry.text.unit"
          class="text-gray-700"
          data-test="chart-legend-unit"
          >· {{ entry.text.unit }}</span
        >
      </li>
    </ul>
    <p
      v-if="readout"
      class="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-0.5"
      aria-hidden="true"
      data-test="chart-readout"
    >
      <template v-if="time != null">
        <b class="font-semibold tabular-nums">{{ time }}</b>
        <span
          v-for="entry in entries"
          :key="entry.key"
          class="flex items-center gap-1 tabular-nums"
          data-test="chart-readout-value"
        >
          <ChartSwatch :entry="entry" />{{ readings[entry.key] }}
        </span>
      </template>
      <span v-else class="text-gray-700">{{ t('components.chart.hint') }}</span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ChartSwatch from './ChartSwatch.vue';
import type { LegendEntry } from './entries';

withDefaults(
  defineProps<{
    entries: LegendEntry[];
    // Whether there is a plot to read
    readout: boolean;
    // Value under the cursor per series key, formatted
    readings?: Record<string, string>;
    // The cursor time, formatted; the hint without it
    time?: string;
  }>(),
  { readings: () => ({}), time: undefined }
);

const { t } = useI18n();
</script>
