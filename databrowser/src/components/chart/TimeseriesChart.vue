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

            <g v-if="axes.length > 0" class="text-xs">
              <line
                v-for="(tick, i) in axes[0].scale.ticks"
                :key="`grid-${i}`"
                :x1="ml"
                :x2="width - mr"
                :y1="axes[0].y(tick)"
                :y2="axes[0].y(tick)"
                class="stroke-gray-300"
                data-test="timeseries-chart-gridline"
              />
              <g v-for="axis in axes" :key="axis.unit">
                <text
                  v-for="(tick, i) in axis.scale.ticks"
                  :key="tick"
                  :x="axis.side === 'left' ? ml - 6 : width - mr + 6"
                  :y="axis.y(tick) + 4"
                  :text-anchor="axis.side === 'left' ? 'end' : 'start'"
                  class="fill-gray-700"
                >
                  {{ axis.labels[i] }}
                </text>
                <text
                  :x="axis.side === 'left' ? ml - 6 : width - mr + 6"
                  :y="top - 8"
                  :text-anchor="axis.side === 'left' ? 'end' : 'start'"
                  class="fill-gray-900 text-2xs font-semibold"
                  data-test="timeseries-chart-unit"
                >
                  {{ axis.name }}
                </text>
              </g>
            </g>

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

            <g v-for="lane in lanes" :key="lane.key">
              <text
                :x="ml"
                :y="lane.y - 4"
                class="fill-gray-900 text-2xs font-semibold"
              >
                {{ lane.label }}
              </text>
              <g
                v-for="segment in lane.segments"
                :key="segment.from"
                data-test="timeseries-chart-band-segment"
              >
                <title>{{ segment.title }}</title>
                <rect
                  :x="segment.x"
                  :y="lane.y"
                  :width="segment.width"
                  :height="LANE_HEIGHT"
                  :class="segment.tint.fill"
                />
                <line
                  :x1="segment.x"
                  :x2="segment.x"
                  :y1="lane.y"
                  :y2="lane.y + LANE_HEIGHT"
                  :class="segment.tint.stroke"
                  stroke-width="1.5"
                />
                <text
                  v-if="segment.labelled"
                  :x="segment.x + segment.width / 2"
                  :y="lane.y + 14"
                  text-anchor="middle"
                  class="text-[11px] font-semibold"
                  :class="segment.tint.text"
                >
                  {{ segment.value }}
                </text>
              </g>
            </g>

            <g class="text-xs">
              <line
                :x1="ml"
                :x2="width - mr"
                :y1="axisY"
                :y2="axisY"
                class="stroke-gray-300"
              />
              <g v-for="tick in ticks" :key="tick.t">
                <line
                  :x1="x(tick.t)"
                  :x2="x(tick.t)"
                  :y1="axisY"
                  :y2="axisY + 4"
                  class="stroke-gray-300"
                />
                <text
                  :x="x(tick.t)"
                  :y="axisY + 16"
                  text-anchor="middle"
                  class="fill-gray-700"
                  :class="{ 'font-semibold': tick.major }"
                >
                  {{ tick.label }}
                </text>
              </g>
            </g>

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
          <div
            v-if="tooltip != null"
            class="pointer-events-none absolute z-10 flex max-w-[min(20rem,65%)] flex-col gap-0.5 rounded-sm border border-gray-300 bg-white px-2 py-1.5 text-xs shadow-md"
            :style="tooltip"
            :data-side="tooltipSide"
            aria-hidden="true"
            data-test="chart-tooltip"
          >
            <p class="font-semibold tabular-nums">{{ cursorTime }}</p>
            <p
              v-for="entry in legendEntries"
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
import { useElementSize, useEventListener, useMediaQuery } from '@vueuse/core';
import { computed, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import type { TimeRange } from '@/domain/timeseries/ranges';
import { bandSegments, bandTintIndex, labelFits, segmentAt } from './bands';
import ChartLegend from './ChartLegend.vue';
import ChartMarker from './ChartMarker.vue';
import ChartSummaryTable from './ChartSummaryTable.vue';
import ChartSwatch from './ChartSwatch.vue';
import { clampTime, numberAt, stepCursor } from './cursor';
import type { LegendEntry, SummaryRow } from './entries';
import {
  chartState,
  formatNumber,
  formatTick,
  formatTime,
  formatValue,
  legendText,
  summarize,
  Translate,
  unitName,
} from './labels';
import {
  clipToRange,
  countInRange,
  createArrayMemo,
  extent,
  finiteNumbers,
  finiteTimes,
  gapThreshold,
  linePath,
  lineRuns,
  LineRuns,
} from './lines';
import { alignedScale, floorAtZero, groupByUnit, niceScale } from './scales';
import { bandTint, SeriesStyle, seriesStyle } from './seriesStyle';
import { timeTicks } from './timeTicks';
import type {
  ChartSeries,
  NumberPoint,
  NumberSeries,
  StringPoint,
  StringSeries,
} from './types';
import { useChartCursor } from './useChartCursor';

const props = withDefaults(
  defineProps<{
    series: readonly ChartSeries[];
    range: TimeRange;
    // Marks the moment and shades the future after it, for forecasts
    now?: number;
    loading?: boolean;
    // Shown instead of the chart, already worded
    error?: string;
    // The line of values under the legend also where the tooltip reads them
    valueRow?: boolean;
  }>(),
  {
    now: undefined,
    loading: false,
    error: undefined,
    valueRow: false,
  }
);

const { t: translate, locale } = useI18n();
const t: Translate = (key, named) => translate(key, named);
const cursor = useChartCursor();
const clipId = useId();

const host = ref<HTMLElement>();
const { width: hostWidth } = useElementSize(host);

const PLOT_HEIGHT = 200;
const LANE_HEIGHT = 20;
const LANE_STEP = LANE_HEIGHT + 18;
const PX_PER_BUCKET = 2;
// Generous widths of a character, so labels never run into each other
const TICK_CHAR_PX = 7.2;
const SEGMENT_CHAR_PX = 7.5;
const TOUCH_SLOP_PX = 8;
// The slider names every value only up to this many series
const VALUE_TEXT_MAX_SERIES = 3;

interface Entry<S extends ChartSeries = ChartSeries> {
  series: S;
  style: SeriesStyle;
  threshold: number;
}

// Work on the points arrays is cached by their identity, so a new series
// list around the same arrays costs nothing
const cleanMemo = createArrayMemo<{
  points: NumberPoint[] | StringPoint[];
  threshold: number;
}>();
const clipMemo = createArrayMemo<NumberPoint[]>();
const runsMemo = createArrayMemo<LineRuns>();
const segmentsMemo = createArrayMemo<ReturnType<typeof bandSegments>>();

const entries = computed<Entry[]>(() =>
  props.series.map((series, i) => {
    const clean = cleanMemo(
      series.points,
      `${series.period}|${series.points.length}`,
      () => {
        const points =
          series.kind === 'number'
            ? finiteNumbers(series.points)
            : finiteTimes(series.points);
        return { points, threshold: gapThreshold(points, series.period) };
      }
    );
    return {
      series: { ...series, points: clean.points } as ChartSeries,
      style: seriesStyle(series.styleIndex ?? i),
      threshold: clean.threshold,
    };
  })
);

const state = computed(() =>
  chartState({
    series: entries.value.map((e) => e.series),
    range: props.range,
    loading: props.loading,
    error: props.error,
  })
);

const groups = computed(() =>
  groupByUnit(
    entries.value
      .map((e) => e.series)
      .filter((s): s is NumberSeries => s.kind === 'number')
  )
);

const isDrawn = (e: Entry) =>
  e.series.kind === 'string' || groups.value.units.includes(e.series.unit);

const drawnEntries = computed(() => entries.value.filter(isDrawn));

const lineEntries = computed(
  () =>
    drawnEntries.value.filter(
      (e) => e.series.kind === 'number'
    ) as Entry<NumberSeries>[]
);

const bandEntries = computed(
  () =>
    drawnEntries.value.filter(
      (e) => e.series.kind === 'string'
    ) as Entry<StringSeries>[]
);

const rangeKey = computed(() => `${props.range.from}|${props.range.to}`);

const clipped = (e: Entry<NumberSeries>) =>
  clipMemo(e.series.points, rangeKey.value, () =>
    clipToRange(e.series.points, props.range, e.threshold)
  );

const inRange = (t: number | undefined): t is number =>
  t != null && t >= props.range.from && t <= props.range.to;

const width = computed(() => Math.max(240, Math.round(hostWidth.value)));
const hasLines = computed(() => groups.value.units.length > 0);
const nowShown = computed(
  () => inRange(props.now) && props.now < props.range.to
);
const top = computed(() => (hasLines.value || nowShown.value ? 22 : 4));
const plotH = computed(() => (hasLines.value ? PLOT_HEIGHT : 0));
const tickCount = computed(() => Math.max(2, Math.floor(plotH.value / 45)));

// The right axis takes as many steps as the left one, so its ticks sit on
// the left axis' gridlines
const axes = computed(() => {
  let intervals = 0;
  return groups.value.units.map((unit, index) => {
    const values = lineEntries.value
      .filter((e) => e.series.unit === unit)
      .flatMap(clipped);
    const { min, max } = extent(values);
    const lo = floorAtZero(min, max);
    const scale =
      index === 0
        ? niceScale(lo, max, tickCount.value)
        : alignedScale(lo, max, intervals);
    intervals = scale.ticks.length - 1;
    const span = scale.hi - scale.lo || 1;
    return {
      unit,
      name: unitName(unit, t),
      side: index === 0 ? ('left' as const) : ('right' as const),
      scale,
      labels: scale.ticks.map((v) => formatTick(v, scale.step, locale.value)),
      y: (v: number) =>
        top.value + plotH.value - ((v - scale.lo) / span) * plotH.value,
    };
  });
});

const marginFor = (side: 'left' | 'right') => {
  const axis = axes.value.find((a) => a.side === side);
  if (axis == null) return 12;
  const longest = Math.max(
    axis.name.length,
    ...axis.labels.map((l) => l.length)
  );
  return Math.max(28, Math.ceil(longest * TICK_CHAR_PX) + 12);
};

const ml = computed(() => marginFor('left'));
const mr = computed(() => marginFor('right'));
const plotW = computed(() => Math.max(1, width.value - ml.value - mr.value));

const lanesTop = computed(
  () => top.value + plotH.value + (hasLines.value ? 18 : 14)
);
const axisY = computed(() =>
  bandEntries.value.length === 0
    ? top.value + plotH.value
    : lanesTop.value + bandEntries.value.length * LANE_STEP - 14
);
const height = computed(() => axisY.value + 22);

const x = (t: number) =>
  ml.value +
  ((t - props.range.from) / Math.max(1, props.range.to - props.range.from)) *
    plotW.value;

const axisFor = (unit: string) => axes.value.find((a) => a.unit === unit);

const lines = computed(() => {
  const buckets = Math.max(10, Math.floor(plotW.value / PX_PER_BUCKET));
  return lineEntries.value.map((e) => {
    const axis = axisFor(e.series.unit);
    const { runs, decimated } = runsMemo(
      e.series.points,
      `${rangeKey.value}|${buckets}`,
      () => lineRuns(clipped(e), e.threshold, buckets)
    );
    return {
      key: e.series.key,
      style: e.style,
      decimated,
      d: axis ? linePath(runs, x, axis.y) : '',
    };
  });
});

const segmentsOf = (e: Entry<StringSeries>) =>
  segmentsMemo(e.series.points, rangeKey.value, () =>
    bandSegments(e.series.points, e.series.period, props.range)
  );

const lanes = computed(() =>
  bandEntries.value.map((e, i) => {
    const segments = segmentsOf(e);
    const tints = bandTintIndex(segments);
    return {
      key: e.series.key,
      label: e.series.label,
      y: lanesTop.value + i * LANE_STEP,
      segments: segments.map((s) => {
        const segmentX = x(s.from);
        const segmentWidth = Math.max(1, x(s.to) - segmentX);
        return {
          ...s,
          x: segmentX,
          width: segmentWidth,
          tint: bandTint(tints.get(s.value) ?? 0),
          labelled: labelFits(segmentWidth, s.value, SEGMENT_CHAR_PX),
          title: t('components.chart.bandSpan', {
            value: s.value,
            from: formatTime(s.from),
            to: formatTime(s.to),
          }),
        };
      }),
    };
  })
);

const ticks = computed(() => timeTicks(props.range, plotW.value));

const nowX = computed(() =>
  nowShown.value && props.now != null ? x(props.now) : null
);

const cursorX = computed(() =>
  inRange(cursor.value) ? x(cursor.value) : null
);

const cursorMarks = computed(() => {
  const at = cursor.value;
  if (!inRange(at)) return [];
  return lineEntries.value.flatMap((e) => {
    const point = numberAt(e.series.points, at, e.threshold);
    const axis = axisFor(e.series.unit);
    return point == null || axis == null
      ? []
      : [
          {
            key: e.series.key,
            style: e.style,
            x: x(point.t),
            y: axis.y(point.value),
          },
        ];
  });
});

const legendEntries = computed<LegendEntry[]>(() =>
  drawnEntries.value.map((e) => ({
    key: e.series.key,
    kind: e.series.kind,
    style: e.style,
    text: legendText(e.series, t),
  }))
);

const readingOf = (e: Entry, at: number): string => {
  if (e.series.kind === 'number') {
    const point = numberAt(e.series.points, at, e.threshold);
    return point == null
      ? '–'
      : formatValue(point.value, e.series.unit, locale.value);
  }
  return segmentAt(segmentsOf(e as Entry<StringSeries>), at)?.value ?? '–';
};

const readings = computed<Record<string, string>>(() => {
  const at = cursor.value;
  if (!inRange(at)) return {};
  return Object.fromEntries(
    drawnEntries.value.map((e) => [e.series.key, readingOf(e, at)])
  );
});

const cursorTime = computed(() =>
  inRange(cursor.value) ? formatTime(cursor.value) : undefined
);

const fullReading = (time: string) =>
  t('components.chart.cursorValue', {
    time,
    readings: legendEntries.value
      .map((e) =>
        t('components.chart.reading', {
          name: e.text.name,
          value: readings.value[e.key] ?? '–',
        })
      )
      .join(t('components.chart.separator', {})),
  });

// Read on every step, so short: the time, and the values only for a few
// series. The live region carries the full reading
const valueText = computed(() => {
  if (cursorTime.value == null) return t('components.chart.hint', {});
  return legendEntries.value.length > VALUE_TEXT_MAX_SERIES
    ? cursorTime.value
    : fullReading(cursorTime.value);
});

const liveReading = ref('');

const hiddenNames = computed(() =>
  groups.value.hidden
    .map((s) => legendText(s, t).name)
    .join(t('components.chart.separator', {}))
);

const countText = computed(() => {
  const count = drawnEntries.value.reduce(
    (sum, e) => sum + countInRange(e.series.points, props.range),
    0
  );
  const named = { count: formatNumber(count, locale.value, 0) };
  return lines.value.some((l) => l.decimated)
    ? translate('components.chart.valuesDecimated', named, count)
    : translate('components.chart.values', named, count);
});

const summaryCaption = computed(() =>
  t('components.chart.table.caption', {
    from: formatTime(props.range.from),
    to: formatTime(props.range.to),
  })
);

const summaryRows = computed<SummaryRow[]>(() =>
  drawnEntries.value.map((e) => {
    const summary = summarize(e.series, props.range);
    const label = legendText(e.series, t).name;
    if (summary == null) {
      return { key: e.series.key, label, count: '0', range: '–', latest: '–' };
    }
    const unit = e.series.kind === 'number' ? e.series.unit : '';
    const show = (v: number | string) =>
      typeof v === 'number' ? formatValue(v, unit, locale.value) : v;
    return {
      key: e.series.key,
      label,
      count: formatNumber(summary.count, locale.value, 0),
      range:
        summary.kind === 'number'
          ? t('components.chart.table.between', {
              min: show(summary.min),
              max: show(summary.max),
            })
          : summary.values.join(', '),
      latest: t('components.chart.table.latestAt', {
        value: show(summary.latest.value),
        time: formatTime(summary.latest.t),
      }),
    };
  })
);

const setCursorFrom = (event: PointerEvent) => {
  const box = (event.currentTarget as SVGElement).getBoundingClientRect();
  const fraction = Math.min(
    1,
    Math.max(0, (event.clientX - box.left - ml.value) / plotW.value)
  );
  cursor.value =
    props.range.from + fraction * (props.range.to - props.range.from);
};

const capture = (event: PointerEvent) =>
  (event.currentTarget as SVGElement).setPointerCapture?.(event.pointerId);

// A mouse or pen reads where it is. A finger reads on a tap, or follows a
// drag that starts sideways; a vertical swipe stays a scroll of the page
// (touch-pan-y) and leaves the cursor where it was
let touch:
  { pointerId: number; x: number; y: number; dragging: boolean } | undefined;
let pressed = false;

const onPointerDown = (event: PointerEvent) => {
  if (event.pointerType === 'touch') {
    pointing.value = false;
    touched.value = true;
    touch = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
    };
    return;
  }
  pressed = true;
  capture(event);
  setCursorFrom(event);
};

const onPointerMove = (event: PointerEvent) => {
  if (event.pointerType !== 'touch') {
    showTooltip();
    if (pressed || event.pointerType === 'mouse') setCursorFrom(event);
    return;
  }
  if (touch == null || touch.pointerId !== event.pointerId) return;
  if (!touch.dragging) {
    const dx = Math.abs(event.clientX - touch.x);
    const dy = Math.abs(event.clientY - touch.y);
    if (dy >= TOUCH_SLOP_PX && dy >= dx) {
      touch = undefined;
      return;
    }
    if (dx < TOUCH_SLOP_PX) return;
    touch.dragging = true;
    capture(event);
  }
  setCursorFrom(event);
};

// A desktop reads the values in a tooltip, shown while a mouse or pen is on
// the plot or the plot has the keyboard focus, and dismissed with Escape. A
// finger or a narrow screen reads them in the line under the legend
const hoverable = useMediaQuery('(min-width: 768px)');
const pointing = ref(false);
// A finger on a wide screen reads the line under the legend too
const touched = ref(false);

const showTooltip = () => {
  pointing.value = hoverable.value;
};

const onPointerEnter = (event: PointerEvent) => {
  if (event.pointerType !== 'touch') showTooltip();
};

useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape') pointing.value = false;
});

const TOOLTIP_GAP_PX = 12;

// Beside the cursor, on the side with more room, so it never covers the
// points it reads
const tooltipSide = computed(() =>
  cursorX.value != null && cursorX.value > width.value / 2 ? 'left' : 'right'
);
const tooltip = computed(() => {
  if (!pointing.value || cursorX.value == null || cursorTime.value == null) {
    return undefined;
  }
  const at = `${top.value}px`;
  return tooltipSide.value === 'right'
    ? { left: `${cursorX.value + TOOLTIP_GAP_PX}px`, top: at }
    : { right: `${width.value - cursorX.value + TOOLTIP_GAP_PX}px`, top: at };
});

const endGesture = () => {
  touch = undefined;
  pressed = false;
};

const onPointerUp = (event: PointerEvent) => {
  if (touch?.pointerId === event.pointerId && !touch.dragging) {
    setCursorFrom(event);
  }
  endGesture();
};

const onKeyDown = (event: KeyboardEvent) => {
  const next = stepCursor(event.key, cursor.value, props.range);
  if (next === null) return;
  event.preventDefault();
  cursor.value = next;
  // The slider already says it all for a few series
  liveReading.value =
    cursorTime.value == null ||
    legendEntries.value.length <= VALUE_TEXT_MAX_SERIES
      ? ''
      : fullReading(cursorTime.value);
};
</script>
