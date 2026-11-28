// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TimeRange } from '@/domain/timeseries/ranges';
import type { ChartSeries } from './types';

/** What a chart is given; the composables of the chart read it. */
export interface ChartProps {
  series: readonly ChartSeries[];
  range: TimeRange;
  // Marks the moment and shades the future after it, for forecasts
  now?: number;
  loading?: boolean;
  // Shown instead of the chart, already worded
  error?: string;
  // The line of values under the legend also where the tooltip reads them
  valueRow?: boolean;
}
