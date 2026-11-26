// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { decimateMinMax } from '@/domain/timeseries/decimate';
import type { TimeRange } from '@/domain/timeseries/ranges';
import type { NumberPoint, StringPoint } from './types';

interface Timed {
  t: number;
}

// The one place where values that cannot be drawn leave
export const finiteNumbers = (points: readonly NumberPoint[]): NumberPoint[] =>
  points.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.value));

export const finiteTimes = (points: readonly StringPoint[]): StringPoint[] =>
  points.filter((p) => Number.isFinite(p.t));

// First index whose time is at or after t, points in time order
export const lowerBound = (points: readonly Timed[], t: number): number => {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

export const countInRange = (
  points: readonly Timed[],
  range: TimeRange
): number => lowerBound(points, range.to + 1) - lowerBound(points, range.from);

// Longest step between two values that still joins them. The declared period
// is not always the real spacing, so three times the median step counts too:
// otherwise a series that reports less often than its period would never join
export const gapThreshold = (
  points: readonly Timed[],
  periodSeconds: number
): number => {
  const byPeriod = 2 * periodSeconds * 1000;
  if (points.length < 2) return byPeriod;
  const steps = new Float64Array(points.length - 1);
  for (let i = 1; i < points.length; i++) {
    steps[i - 1] = points[i].t - points[i - 1].t;
  }
  steps.sort();
  return Math.max(byPeriod, 3 * steps[(steps.length - 1) >> 1]);
};

const interpolate = (a: NumberPoint, b: NumberPoint, t: number): number =>
  a.value + ((b.value - a.value) * (t - a.t)) / (b.t - a.t);

// The values inside the range, and where the line crosses an edge of it the
// value there, interpolated from the neighbour outside. A neighbour further
// than the threshold is a gap, so it adds nothing
export const clipToRange = (
  points: readonly NumberPoint[],
  range: TimeRange,
  threshold: number
): NumberPoint[] => {
  const start = lowerBound(points, range.from);
  const end = lowerBound(points, range.to + 1);
  const inside = points.slice(start, end);
  const before = points[start - 1];
  const after = points[end];
  const first = inside[0] ?? after;
  const last = inside[inside.length - 1] ?? before;
  if (before != null && first != null && first.t - before.t <= threshold) {
    inside.unshift({
      t: range.from,
      value: interpolate(before, first, range.from),
    });
  }
  if (after != null && last != null && after.t - last.t <= threshold) {
    inside.push({ t: range.to, value: interpolate(last, after, range.to) });
  }
  return inside;
};

export interface LineRuns {
  // Stretches without a gap, each decimated
  runs: NumberPoint[][];
  decimated: boolean;
}

// The bucket budget is shared between the runs by their number of points
export const lineRuns = (
  points: readonly NumberPoint[],
  threshold: number,
  buckets: number
): LineRuns => {
  const runs: NumberPoint[][] = [];
  let decimated = false;
  let start = 0;
  for (let i = 1; i <= points.length; i++) {
    if (i < points.length && points[i].t - points[i - 1].t <= threshold) {
      continue;
    }
    const run = points.slice(start, i);
    const share = Math.max(
      1,
      Math.round((buckets * run.length) / points.length)
    );
    const result = decimateMinMax(run, share);
    if (result.points.length > 0) runs.push(result.points);
    decimated ||= result.decimated;
    start = i;
  }
  return { runs, decimated };
};

// A lone value is a zero-length segment, drawn as a dot by the round cap
export const linePath = (
  runs: readonly NumberPoint[][],
  x: (t: number) => number,
  y: (value: number) => number,
  digits = 1
): string =>
  runs
    .map(
      (run) =>
        run
          .map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(digits)} ${y(p.value).toFixed(digits)}`
          )
          .join('') + (run.length === 1 ? 'h0' : '')
    )
    .join('');

export const extent = (
  points: readonly NumberPoint[]
): { min: number; max: number } => {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    if (p.value < min) min = p.value;
    if (p.value > max) max = p.value;
  }
  return { min, max };
};

// One cached result per array and key, so a computed that runs again with
// the same point arrays, e.g. for an inline series list, reuses the work
export const createArrayMemo = <T>() => {
  const cache = new WeakMap<object, { key: string; value: T }>();
  return (array: object, key: string, compute: () => T): T => {
    const hit = cache.get(array);
    if (hit != null && hit.key === key) return hit.value;
    const value = compute();
    cache.set(array, { key, value });
    return value;
  };
};
