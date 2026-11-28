<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- What a desktop reads at the cursor: the time and each series' value -->
<template>
  <div
    class="pointer-events-none absolute z-10 flex max-w-[min(20rem,65%)] flex-col gap-0.5 rounded-sm border border-gray-300 bg-white px-2 py-1.5 text-xs shadow-md"
    :data-side="side"
    aria-hidden="true"
    data-test="chart-tooltip"
  >
    <p class="font-semibold tabular-nums">{{ time }}</p>
    <p
      v-for="entry in entries"
      :key="entry.key"
      class="flex min-w-0 items-center gap-1.5"
      data-test="chart-tooltip-reading"
    >
      <ChartSwatch :entry="entry" />
      <span class="min-w-0 truncate">{{ entry.text.label }}</span>
      <span class="shrink-0 whitespace-nowrap">{{
        entry.text.detail
          ? t('components.chart.tooltip.withDetail', {
              detail: entry.text.detail,
              value: readings[entry.key] ?? '–',
            })
          : t('components.chart.tooltip.value', {
              value: readings[entry.key] ?? '–',
            })
      }}</span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ChartSwatch from './ChartSwatch.vue';
import type { LegendEntry } from './entries';

defineProps<{
  entries: LegendEntry[];
  readings: Record<string, string>;
  time?: string;
  side: 'left' | 'right';
}>();

const { t } = useI18n();
</script>
