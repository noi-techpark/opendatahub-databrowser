// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TimeRange } from '@/domain/timeseries/ranges';
import type { NumberPoint } from 'opendatahub-vue-design';
import { lowerBound } from './lines';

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

export type Translate = (key: string, named: Record<string, string>) => string;

export interface NumberSummary {
  count: number;
  min: number;
  max: number;
  latest: NumberPoint;
}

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
  return { count: end - start, min, max, latest: points[end - 1] };
};
