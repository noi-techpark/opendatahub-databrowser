// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';
import {
  clipToRange,
  countInRange,
  createArrayMemo,
  extent,
  finiteNumbers,
  gapThreshold,
  linePath,
  lineRuns,
  lowerBound,
} from './lines';
import type { NumberPoint } from './types';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const every5min = (values: number[], start = 0): NumberPoint[] =>
  values.map((value, i) => ({ t: start + i * 5 * MIN, value }));

describe('finiteNumbers', () => {
  it('drops values and times that cannot be drawn', () => {
    expect(
      finiteNumbers([
        { t: 0, value: 1 },
        { t: 1, value: Number.NaN },
        { t: Number.NaN, value: 2 },
        { t: 2, value: Infinity },
        { t: 3, value: 4 },
      ])
    ).toEqual([
      { t: 0, value: 1 },
      { t: 3, value: 4 },
    ]);
  });
});

describe('lowerBound', () => {
  const points = every5min([1, 2, 3, 4]);
  it('finds the first point at or after a time', () => {
    expect(lowerBound(points, 0)).toBe(0);
    expect(lowerBound(points, 5 * MIN)).toBe(1);
    expect(lowerBound(points, 6 * MIN)).toBe(2);
    expect(lowerBound(points, 99 * MIN)).toBe(4);
  });
});

describe('countInRange', () => {
  it('counts only the points inside, ends included', () => {
    const points = every5min([0, 1, 2, 3, 4, 5, 6]);
    expect(countInRange(points, { from: 11 * MIN, to: 21 * MIN })).toBe(2);
    expect(countInRange(points, { from: 10 * MIN, to: 20 * MIN })).toBe(3);
  });
});

describe('gapThreshold', () => {
  it('joins over up to two missing values of a regular series', () => {
    expect(gapThreshold(every5min([1, 2, 3]), 300)).toBe(15 * MIN);
  });

  it('follows the real spacing when it is wider than the period', () => {
    const hourly = [0, 60, 120, 180].map((m) => ({ t: m * MIN, value: 1 }));
    expect(gapThreshold(hourly, 300)).toBe(180 * MIN);
  });

  it('is two periods with fewer than two points', () => {
    expect(gapThreshold([], 600)).toBe(20 * MIN);
  });
});

describe('clipToRange', () => {
  const range = { from: 10 * MIN, to: 20 * MIN };

  it('interpolates the value at each edge from a near neighbour', () => {
    const points = every5min([0, 10, 20, 30, 40, 50], 2 * MIN);
    // 2, 7, 12, 17, 22, 27 minutes
    expect(clipToRange(points, range, 15 * MIN)).toEqual([
      { t: 10 * MIN, value: 16 },
      { t: 12 * MIN, value: 20 },
      { t: 17 * MIN, value: 30 },
      { t: 20 * MIN, value: 36 },
    ]);
  });

  it('leaves out a neighbour beyond the gap threshold', () => {
    // A value of 500 a month before the range, then the range's own
    const points = [
      { t: range.from - 30 * DAY, value: 500 },
      ...every5min([40, 59, 45], range.from),
    ];
    const clipped = clipToRange(points, range, 15 * MIN);
    expect(clipped.map((p) => p.value)).toEqual([40, 59, 45]);
    expect(extent(clipped)).toEqual({ min: 40, max: 59 });
  });

  it('crosses a range without values between two near neighbours', () => {
    const points = [
      { t: 5 * MIN, value: 0 },
      { t: 25 * MIN, value: 20 },
    ];
    expect(clipToRange(points, range, 30 * MIN)).toEqual([
      { t: 10 * MIN, value: 5 },
      { t: 20 * MIN, value: 15 },
    ]);
    expect(clipToRange(points, range, 10 * MIN)).toEqual([]);
  });
});

describe('lineRuns', () => {
  it('breaks the line where values are missing', () => {
    const points = [...every5min([1, 2, 3]), ...every5min([4, 5], 60 * MIN)];
    const { runs, decimated } = lineRuns(points, 10 * MIN, 100);
    expect(runs.map((run) => run.map((p) => p.value))).toEqual([
      [1, 2, 3],
      [4, 5],
    ]);
    expect(decimated).toBe(false);
  });

  it('decimates within the bucket budget and keeps the peaks', () => {
    const values = Array.from({ length: 5000 }, (_, i) => i % 10);
    values[2500] = 1000;
    const { runs, decimated } = lineRuns(every5min(values), 10 * MIN, 750);
    expect(decimated).toBe(true);
    expect(runs).toHaveLength(1);
    expect(runs[0].length).toBeLessThanOrEqual(1500);
    expect(Math.max(...runs[0].map((p) => p.value))).toBe(1000);
  });
});

describe('linePath', () => {
  it('moves to the start of each run and draws a lone value as a dot', () => {
    const path = linePath(
      [
        [
          { t: 0, value: 0 },
          { t: 1, value: 10 },
        ],
        [{ t: 3, value: 5 }],
      ],
      (t) => t * 10,
      (v) => 100 - v
    );
    expect(path).toBe('M0.0 100.0L10.0 90.0M30.0 95.0h0');
  });
});

describe('createArrayMemo', () => {
  it('computes once per array and key', () => {
    const memo = createArrayMemo<number>();
    const compute = vi.fn(() => 42);
    const points: NumberPoint[] = [];
    memo(points, 'a', compute);
    memo(points, 'a', compute);
    expect(compute).toHaveBeenCalledOnce();
    memo(points, 'b', compute);
    memo([], 'b', compute);
    expect(compute).toHaveBeenCalledTimes(3);
  });
});
