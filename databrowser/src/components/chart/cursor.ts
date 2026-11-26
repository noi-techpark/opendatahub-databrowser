// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TimeRange } from '@/domain/timeseries/ranges';
import { lowerBound } from './lines';
import type { NumberPoint } from './types';

// The value nearest to t, unless t falls in a gap or outside the series:
// inside a stretch of values the nearest one is at most half a threshold away
export const numberAt = (
  points: readonly NumberPoint[],
  t: number,
  threshold: number
): NumberPoint | undefined => {
  const i = lowerBound(points, t);
  const before = points[i - 1];
  const after = points[i];
  const nearest =
    before == null || (after != null && after.t - t < t - before.t)
      ? after
      : before;
  return nearest != null && Math.abs(nearest.t - t) <= threshold / 2
    ? nearest
    : undefined;
};

export const clampTime = (t: number, range: TimeRange) =>
  Math.min(range.to, Math.max(range.from, t));

// The cursor after a key press: null when the key does nothing, undefined
// when it clears the cursor. As on a slider, up and right go later. Without a
// cursor, the first press starts at the end of the range
export const stepCursor = (
  key: string,
  cursor: number | undefined,
  range: TimeRange
): number | undefined | null => {
  const span = range.to - range.from;
  const at = cursor ?? range.to;
  const step = cursor == null ? 0 : span / 100;
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowDown':
      return clampTime(at - step, range);
    case 'ArrowRight':
    case 'ArrowUp':
      return clampTime(at + step, range);
    case 'PageDown':
      return clampTime(at - span / 10, range);
    case 'PageUp':
      return clampTime(at + span / 10, range);
    case 'Home':
      return range.from;
    case 'End':
      return range.to;
    case 'Escape':
      return cursor == null ? null : undefined;
    default:
      return null;
  }
};
