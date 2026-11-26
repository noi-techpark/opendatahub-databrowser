// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { format } from 'date-fns';
import { DEFAULT_DATE_TIME_FORMAT } from '@/config/utils';
import type { TimeRange } from '@/domain/timeseries/ranges';
import { countInRange, lowerBound } from './lines';
import { decimalsOf } from './scales';
import type { ChartSeries, NumberPoint, StringPoint } from './types';

export const formatTime = (t: number): string =>
  format(t, DEFAULT_DATE_TIME_FORMAT);

export const formatNumber = (
  value: number,
  locale: string,
  maximumFractionDigits = 2
): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits }).format(value);

export const formatValue = (
  value: number,
  unit: string,
  locale: string
): string => {
  const text = formatNumber(value, locale);
  return unit ? `${text} ${unit}` : text;
};

// As many decimals as the tick step has, so 0.5 steps read 0.5, 1, 1.5
export const formatTick = (
  value: number,
  step: number,
  locale: string
): string => formatNumber(value, locale, decimalsOf(step));

export type Translate = (key: string, named: Record<string, string>) => string;

export interface LegendText {
  // The label, marked when a forecast
  label: string;
  detail?: string;
  // Axis name of the unit; undefined for a text series
  unit?: string;
  // Label and detail, as the hidden table and the readings name the series
  name: string;
  // Everything, for the tooltip of a truncated entry
  title: string;
}

export const unitName = (unit: string, t: Translate): string =>
  unit || t('components.chart.unitless', {});

export const legendText = (series: ChartSeries, t: Translate): LegendText => {
  const label = series.forecast
    ? t('components.chart.legend.forecast', { label: series.label })
    : series.label;
  const name = series.detail
    ? t('components.chart.legend.detail', { label, detail: series.detail })
    : label;
  const unit = series.kind === 'number' ? unitName(series.unit, t) : undefined;
  return {
    label,
    detail: series.detail,
    unit,
    name,
    title: unit ? t('components.chart.legend.unit', { name, unit }) : name,
  };
};

export type ChartState = 'error' | 'no-series' | 'loading' | 'empty' | 'ready';

// An error wins; while loading, values of the previous range stay drawn
export const chartState = (options: {
  series: readonly ChartSeries[];
  range: TimeRange;
  loading: boolean;
  error?: string;
}): ChartState => {
  if (options.error) return 'error';
  if (options.series.length === 0) return 'no-series';
  const hasValues = options.series.some(
    (s) => countInRange(s.points, options.range) > 0
  );
  if (hasValues) return 'ready';
  return options.loading ? 'loading' : 'empty';
};

export interface NumberSummary {
  kind: 'number';
  count: number;
  min: number;
  max: number;
  latest: NumberPoint;
}

export interface StringSummary {
  kind: 'string';
  count: number;
  // Distinct values, by name
  values: string[];
  latest: StringPoint;
}

export type SeriesSummary = NumberSummary | StringSummary;

export const summarizeNumbers = (
  points: readonly NumberPoint[],
  range: TimeRange
): NumberSummary | undefined => {
  const start = lowerBound(points, range.from);
  const end = lowerBound(points, range.to + 1);
  if (end <= start) return undefined;
  let min = Infinity;
  let max = -Infinity;
  for (let i = start; i < end; i++) {
    min = Math.min(min, points[i].value);
    max = Math.max(max, points[i].value);
  }
  return {
    kind: 'number',
    count: end - start,
    min,
    max,
    latest: points[end - 1],
  };
};

const summarizeStrings = (
  points: readonly StringPoint[],
  range: TimeRange
): StringSummary | undefined => {
  const start = lowerBound(points, range.from);
  const end = lowerBound(points, range.to + 1);
  if (end <= start) return undefined;
  const values = new Set<string>();
  for (let i = start; i < end; i++) values.add(points[i].value);
  return {
    kind: 'string',
    count: end - start,
    values: [...values].sort(),
    latest: points[end - 1],
  };
};

// What the hidden table says of a series within the range; undefined when it
// has no value there
export const summarize = (
  series: ChartSeries,
  range: TimeRange
): SeriesSummary | undefined =>
  series.kind === 'number'
    ? summarizeNumbers(series.points, range)
    : summarizeStrings(series.points, range);
