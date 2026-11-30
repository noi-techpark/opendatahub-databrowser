// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TimeRange } from '@/domain/timeseries/ranges';
import { clipToRange, extent, gapThreshold, linePath, lineRuns } from './lines';
import type { NumberPoint } from 'opendatahub-vue-design';

export const SPARKLINE_BUCKETS = 60;

// Path in a 100 x 24 box: time across, the values between their own minimum
// and maximum with 2 units of room, a flat series in the middle; gaps stay
// open. Points are finite and in time order
export const sparklinePath = (
  points: readonly NumberPoint[],
  range: TimeRange,
  periodSeconds: number
): string => {
  const threshold = gapThreshold(points, periodSeconds);
  const clipped = clipToRange(points, range, threshold);
  if (clipped.length === 0) return '';
  const { min, max } = extent(clipped);
  const span = range.to - range.from || 1;
  const { runs } = lineRuns(clipped, threshold, SPARKLINE_BUCKETS);
  return linePath(
    runs,
    (t) => ((t - range.from) / span) * 100,
    (v) => (max === min ? 12 : 22 - ((v - min) / (max - min)) * 20),
    2
  );
};
