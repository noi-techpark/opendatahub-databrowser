// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TimeRange } from '@/domain/timeseries/ranges';
import { gapThreshold } from './lines';
import type { StringPoint } from './types';

export interface BandSegment {
  from: number;
  to: number;
  value: string;
}

// A value holds until the next one, or for one period when the next is
// further than the gap threshold or missing. Neighbours with the same value
// merge; segments are clipped to the range
export const bandSegments = (
  points: readonly StringPoint[],
  periodSeconds: number,
  range: TimeRange
): BandSegment[] => {
  const threshold = gapThreshold(points, periodSeconds);
  const segments: BandSegment[] = [];
  for (let i = 0; i < points.length; i++) {
    const { t, value } = points[i];
    const next = points[i + 1];
    const end =
      next != null && next.t - t <= threshold
        ? next.t
        : t + periodSeconds * 1000;
    const from = Math.max(t, range.from);
    const to = Math.min(end, range.to);
    if (to <= from) continue;
    const last = segments[segments.length - 1];
    if (last != null && last.value === value && last.to === from) {
      last.to = to;
    } else {
      segments.push({ from, to, value });
    }
  }
  return segments;
};

// Tint index per value, by name, so the same set of states gets the same
// tints whatever order they show up in
export const bandTintIndex = (
  segments: readonly BandSegment[]
): Map<string, number> => {
  const values = [...new Set(segments.map((s) => s.value))].sort();
  return new Map(values.map((value, i) => [value, i]));
};

// A segment wide enough carries its label, a narrower one only its tooltip
export const labelFits = (
  widthPx: number,
  label: string,
  charPx: number
): boolean => widthPx >= label.length * charPx + 8;

export const segmentAt = (
  segments: readonly BandSegment[],
  t: number
): BandSegment | undefined =>
  segments.find((s) => s.from <= t && t < s.to) ??
  segments.find((s) => s.to === t);
