// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { SPARKLINE_BUCKETS, sparklinePath } from './sparkline';

const MIN = 60_000;
const range = { from: 0, to: 100 * MIN };

// [command, x, y] of each step of the path
const steps = (path: string) =>
  [...path.matchAll(/([ML])(-?[\d.]+) (-?[\d.]+)/g)].map(
    (m) => [m[1], Number(m[2]), Number(m[3])] as const
  );

const every = (minutes: number, values: number[], start = 0) =>
  values.map((value, i) => ({ t: (start + i * minutes) * MIN, value }));

describe('sparklinePath', () => {
  it('spans the box from the lowest to the highest value', () => {
    const drawn = steps(
      sparklinePath(every(25, [10, 30, 20, 15, 25]), range, 1500)
    );
    expect(drawn.map(([, x]) => x)).toEqual([0, 25, 50, 75, 100]);
    // The highest value at the top, the lowest at the bottom
    expect(drawn[1][2]).toBe(2);
    expect(drawn[0][2]).toBe(22);
    expect(drawn[2][2]).toBe(12);
    expect(drawn.filter(([c]) => c === 'M')).toHaveLength(1);
  });

  it('draws a flat series in the middle', () => {
    const drawn = steps(sparklinePath(every(50, [3, 3, 3]), range, 3000));
    expect(drawn.every(([, , y]) => y === 12)).toBe(true);
  });

  it('leaves a gap open', () => {
    const points = [...every(5, [1, 2, 3]), ...every(5, [4, 5], 60)];
    expect(
      steps(sparklinePath(points, range, 300)).filter(([c]) => c === 'M')
    ).toHaveLength(2);
  });

  it('ignores a value long before the range', () => {
    const points = [
      { t: -30 * 24 * 60 * MIN, value: 500 },
      ...every(25, [40, 60, 50, 45, 55]),
    ];
    const drawn = steps(sparklinePath(points, range, 1500));
    expect(drawn[0]).toEqual(['M', 0, 22]);
    expect(Math.min(...drawn.map(([, x]) => x))).toBe(0);
    expect(drawn[1][2]).toBe(2);
  });

  it('keeps at most twice the buckets of points', () => {
    const points = Array.from({ length: 288 }, (_, i) => ({
      t: (i * 100 * MIN) / 287,
      value: Math.sin(i),
    }));
    expect(steps(sparklinePath(points, range, 20)).length).toBeLessThanOrEqual(
      2 * SPARKLINE_BUCKETS
    );
  });

  it('is empty without points', () => {
    expect(sparklinePath([], range, 300)).toBe('');
  });
});
