<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <span
    class="inline-flex h-6 w-full min-w-16 items-center"
    data-test="timeseries-sparkline"
    :data-state="state"
  >
    <span
      v-if="state === 'pending'"
      class="h-1 w-full animate-pulse rounded-sm bg-gray-200"
    ></span>
    <span v-else-if="state === 'ready'" class="contents">
      <svg
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        class="size-full"
        role="img"
        :aria-label="description"
      >
        <path
          :d="path"
          fill="none"
          class="stroke-green-400"
          stroke-width="1.5"
          stroke-linejoin="round"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    </span>
    <span v-else :title="state === 'failed' ? failedText : undefined">
      <span aria-hidden="true">–</span>
      <span class="sr-only">{{
        state === 'failed' ? failedText : t('components.chart.sparklineEmpty')
      }}</span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { TimeRange } from '@/domain/timeseries/ranges';
import { formatValue, summarizeNumbers } from './labels';
import { finiteNumbers } from './lines';
import { sparklinePath } from './sparkline';
import type { NumberPoint } from 'opendatahub-vue-design';

// Draws only: the cell that holds it decides when to load
const props = withDefaults(
  defineProps<{
    // Undefined until the values are loaded
    points?: readonly NumberPoint[];
    range: TimeRange;
    // Seconds between two values, the mperiod of the series
    period: number;
    // What the line is of, read by a screen reader with its numbers
    label: string;
    unit?: string;
    // The request failed, or the series is not a number
    failed?: boolean;
  }>(),
  { points: undefined, unit: '', failed: false }
);

const { t, locale } = useI18n();

const finite = computed(() =>
  props.points == null ? undefined : finiteNumbers(props.points)
);

const summary = computed(() =>
  finite.value == null ? undefined : summarizeNumbers(finite.value, props.range)
);

const state = computed(() => {
  if (props.failed) return 'failed';
  if (finite.value == null) return 'pending';
  return summary.value == null ? 'empty' : 'ready';
});

const failedText = computed(() => t('components.chart.sparklineFailed'));

const path = computed(() =>
  finite.value == null
    ? ''
    : sparklinePath(finite.value, props.range, props.period)
);

const description = computed(() => {
  const s = summary.value;
  if (s == null) return '';
  const show = (v: number) => formatValue(v, props.unit, locale.value);
  return t('components.chart.sparkline', {
    label: props.label,
    min: show(s.min),
    max: show(s.max),
    latest: show(s.latest.value),
  });
});
</script>
