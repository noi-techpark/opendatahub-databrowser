// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { segmentAt } from './bands';
import { numberAt } from './cursor';
import type { LegendEntry } from './entries';
import { formatValue, legendText } from './labels';
import { formatDateTime } from '../utils/dateTime';
import type { ChartLayout } from './useChartLayout';
import type { ChartSeriesModel, Entry } from './useChartSeries';
import { useChartText } from './useChartText';
import { useChartCursor } from './useChartCursor';
import type { StringSeries } from './types';

// The slider names every value only up to this many series
export const VALUE_TEXT_MAX_SERIES = 3;

/**
 * What the cursor reads: the legend, the value of each series at the cursor,
 * the marks it puts on the lines and the sentences that say it to a screen
 * reader.
 */
export const useChartReadout = (
  series: ChartSeriesModel,
  layout: ChartLayout
) => {
  const { t, locale } = useChartText();
  const cursor = useChartCursor();
  const { drawnEntries, lineEntries, segmentsOf, inRange } = series;

  const cursorX = computed(() =>
    inRange(cursor.value) ? layout.x(cursor.value) : null
  );

  const cursorTime = computed(() =>
    inRange(cursor.value) ? formatDateTime(cursor.value) : undefined
  );

  const cursorMarks = computed(() => {
    const at = cursor.value;
    if (!inRange(at)) return [];
    return lineEntries.value.flatMap((e) => {
      const point = numberAt(e.series.points, at, e.threshold);
      const axis = layout.axisFor(e.series.unit);
      return point == null || axis == null
        ? []
        : [
            {
              key: e.series.key,
              style: e.style,
              x: layout.x(point.t),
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

  return {
    cursor,
    cursorX,
    cursorTime,
    cursorMarks,
    legendEntries,
    readings,
    fullReading,
    valueText,
  };
};

export type ChartReadout = ReturnType<typeof useChartReadout>;
