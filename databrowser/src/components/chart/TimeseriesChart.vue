<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    class="flex min-w-0 flex-col gap-2"
    :aria-busy="loading"
    data-test="timeseries-chart"
    :data-state="state"
  >
    <p
      v-if="state === 'error'"
      role="alert"
      class="bg-hint-error-secondary px-3 py-2 text-sm text-hint-error"
    >
      {{ error }}
    </p>
    <p v-else-if="state === 'no-series'" class="text-sm text-gray-700">
      {{ t('components.chart.noSeries', {}) }}
    </p>

    <template v-else>
      <ChartLegend
        :entries="legendEntries"
        :readout="state === 'ready' && (valueRow || !hoverable || touched)"
        :readings="readings"
        :time="cursorTime"
      />

      <p
        v-if="state === 'loading'"
        role="status"
        class="animate-pulse py-8 text-center text-sm text-gray-700"
      >
        {{ t('components.chart.loading', {}) }}
      </p>
      <p
        v-else-if="state === 'empty'"
        class="py-8 text-center text-sm text-gray-700"
      >
        {{ t('components.chart.noValues', {}) }}
      </p>

      <template v-else>
        <div ref="host" class="relative w-full">
          <svg
            :width="width"
            :height="height"
            :viewBox="`0 0 ${width} ${height}`"
            class="block touch-pan-y outline-none select-none focus-visible:rounded-sm focus-visible:outline-1 focus-visible:outline-green-500"
            :class="{ 'opacity-60': loading }"
            role="slider"
            tabindex="0"
            aria-orientation="horizontal"
            :aria-label="t('components.chart.cursorLabel', {})"
            :aria-valuemin="range.from"
            :aria-valuemax="range.to"
            :aria-valuenow="clampTime(cursor ?? range.to, range)"
            :aria-valuetext="valueText"
            data-test="timeseries-chart-plot"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="onPointerUp"
            @pointercancel="endGesture"
            @pointerenter="onPointerEnter"
            @pointerleave="pointing = false"
            @focus="showTooltip"
            @blur="pointing = false"
            @keydown="onKeyDown"
          >
            <defs>
              <clipPath :id="clipId">
                <rect :x="ml" :y="top" :width="plotW" :height="plotH" />
              </clipPath>
            </defs>

            <g v-if="nowX != null" data-test="timeseries-chart-now">
              <rect
                :x="nowX"
                :y="top"
                :width="Math.max(0, width - mr - nowX)"
                :height="axisY - top"
                class="fill-gray-100"
              />
              <line
                :x1="nowX"
                :x2="nowX"
                :y1="top - 4"
                :y2="axisY"
                class="stroke-gray-700"
                stroke-dasharray="4 3"
              />
              <text
                :x="nowX + 4"
                :y="top - 6"
                class="fill-gray-900 text-2xs font-semibold"
              >
                {{ t('components.chart.now', {}) }}
              </text>
            </g>

            <ChartYAxes
              :axes="axes"
              :width="width"
              :top="top"
              :ml="ml"
              :mr="mr"
            />

            <g :clip-path="`url(#${clipId})`">
              <path
                v-for="line in lines"
                :key="line.key"
                :d="line.d"
                fill="none"
                :class="line.style.stroke"
                :stroke-dasharray="line.style.dash"
                stroke-width="1.5"
                stroke-linejoin="round"
                stroke-linecap="round"
                data-test="timeseries-chart-line"
              />
            </g>

            <ChartBandLanes :lanes="lanes" :ml="ml" />

            <ChartTimeAxis
              :ticks="ticks"
              :x="x"
              :axis-y="axisY"
              :width="width"
              :ml="ml"
              :mr="mr"
            />

            <g v-if="cursorX != null" data-test="timeseries-chart-cursor">
              <line
                :x1="cursorX"
                :x2="cursorX"
                :y1="top"
                :y2="axisY"
                class="stroke-gray-900"
                stroke-dasharray="3 3"
              />
              <g :clip-path="`url(#${clipId})`">
                <ChartMarker
                  v-for="mark in cursorMarks"
                  :key="mark.key"
                  :shape="mark.style.marker"
                  :x="mark.x"
                  :y="mark.y"
                  :class="mark.style.fill"
                  class="stroke-white"
                  stroke-width="1.5"
                />
              </g>
            </g>
          </svg>
          <ChartTooltip
            v-if="tooltip != null"
            :style="tooltip"
            :entries="legendEntries"
            :readings="readings"
            :time="cursorTime"
            :side="tooltipSide"
          />
        </div>

        <p class="sr-only" aria-live="polite" data-test="timeseries-chart-live">
          {{ liveReading }}
        </p>
        <p class="text-xs text-gray-700" data-test="timeseries-chart-count">
          {{ countText }}
        </p>
        <p
          v-if="hiddenNames"
          class="text-xs text-gray-700"
          data-test="timeseries-chart-hidden"
        >
          {{ t('components.chart.hiddenUnits', { series: hiddenNames }) }}
        </p>
        <ChartSummaryTable :caption="summaryCaption" :rows="summaryRows" />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useElementSize } from '@vueuse/core';
import { ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ChartBandLanes from './ChartBandLanes.vue';
import type { ChartProps } from './chartProps';
import ChartLegend from './ChartLegend.vue';
import ChartMarker from './ChartMarker.vue';
import ChartSummaryTable from './ChartSummaryTable.vue';
import ChartTimeAxis from './ChartTimeAxis.vue';
import ChartTooltip from './ChartTooltip.vue';
import ChartYAxes from './ChartYAxes.vue';
import { clampTime } from './cursor';
import { useChartGestures } from './useChartGestures';
import { useChartLayout } from './useChartLayout';
import { useChartReadout } from './useChartReadout';
import { useChartSeries } from './useChartSeries';
import { useChartSummary } from './useChartSummary';

const props = withDefaults(defineProps<ChartProps>(), {
  now: undefined,
  loading: false,
  error: undefined,
  valueRow: false,
});

const { t } = useI18n();
const clipId = useId();

const host = ref<HTMLElement>();
const { width: hostWidth } = useElementSize(host);

const series = useChartSeries(props);
const { state } = series;
const layout = useChartLayout(props, series, hostWidth);
const {
  width,
  height,
  top,
  axisY,
  ml,
  mr,
  plotW,
  plotH,
  x,
  axes,
  lanes,
  lines,
  ticks,
  nowX,
} = layout;
const readout = useChartReadout(series, layout);
const {
  cursor,
  cursorX,
  cursorTime,
  cursorMarks,
  legendEntries,
  readings,
  valueText,
} = readout;
const { hiddenNames, countText, summaryCaption, summaryRows } = useChartSummary(
  props,
  series,
  layout
);
const {
  hoverable,
  pointing,
  touched,
  liveReading,
  tooltip,
  tooltipSide,
  showTooltip,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerEnter,
  endGesture,
  onKeyDown,
} = useChartGestures(props, layout, readout);
</script>
