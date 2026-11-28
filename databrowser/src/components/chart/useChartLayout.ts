// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { formatDateTime } from '../utils/dateTime';
import { bandTintIndex, labelFits } from './bands';
import type { ChartProps } from './chartProps';
import { formatTick, unitName } from './labels';
import { createArrayMemo, extent, linePath, lineRuns, LineRuns } from './lines';
import { alignedScale, floorAtZero, niceScale } from './scales';
import { bandTint } from './seriesStyle';
import { timeTicks } from './timeTicks';
import type { StringSeries } from './types';
import type { ChartSeriesModel, Entry } from './useChartSeries';
import { useChartText } from './useChartText';

export const LANE_HEIGHT = 20;
const PLOT_HEIGHT = 200;
const LANE_STEP = LANE_HEIGHT + 18;
const PX_PER_BUCKET = 2;
// Generous widths of a character, so labels never run into each other
const TICK_CHAR_PX = 7.2;
const SEGMENT_CHAR_PX = 7.5;

/**
 * Where everything sits in the plot: margins from the axis labels, the y
 * axes per unit, the time scale, the lines, the lanes of text bands and the
 * time ticks.
 */
export const useChartLayout = (
  props: ChartProps,
  series: ChartSeriesModel,
  hostWidth: Ref<number>
) => {
  const { t, locale } = useChartText();
  const { groups, lineEntries, bandEntries, clipped, segmentsOf, rangeKey } =
    series;
  const runsMemo = createArrayMemo<LineRuns>();

  const width = computed(() => Math.max(240, Math.round(hostWidth.value)));
  const hasLines = computed(() => groups.value.units.length > 0);
  const nowShown = computed(
    () => series.inRange(props.now) && props.now < props.range.to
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

  const x = (time: number) =>
    ml.value +
    ((time - props.range.from) /
      Math.max(1, props.range.to - props.range.from)) *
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

  const lanes = computed(() =>
    bandEntries.value.map((e: Entry<StringSeries>, i) => {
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
              from: formatDateTime(s.from),
              to: formatDateTime(s.to),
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

  return {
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
    axisFor,
    lines,
    lanes,
    ticks,
    nowX,
  };
};

export type ChartLayout = ReturnType<typeof useChartLayout>;
