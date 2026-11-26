// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { decimateMinMax, NumberPoint } from './decimate';

const series = (values: number[]): NumberPoint[] =>
  values.map((value, i) => ({ t: i * 300_000, value }));

describe('decimateMinMax', () => {
  it('returns a short series untouched', () => {
    const points = series([1, 5, 2, 8]);
    expect(decimateMinMax(points, 10)).toEqual({
      points,
      total: 4,
      decimated: false,
    });
  });

  it('keeps the peaks of a long series within 2 * buckets points', () => {
    const values = Array.from({ length: 5000 }, (_, i) => 10 + (i % 7));
    values[1234] = 500;
    values[3456] = -300;
    const result = decimateMinMax(series(values), 100);
    expect(result.decimated).toBe(true);
    expect(result.total).toBe(5000);
    expect(result.points.length).toBeLessThanOrEqual(200);
    const kept = result.points.map((p) => p.value);
    expect(Math.max(...kept)).toBe(500);
    expect(Math.min(...kept)).toBe(-300);
  });

  it('stays in time order and keeps both ends', () => {
    const points = series(
      Array.from({ length: 1000 }, (_, i) => Math.sin(i / 10) * 50)
    );
    const { points: out } = decimateMinMax(points, 50);
    expect(out[0]).toBe(points[0]);
    expect(out[out.length - 1]).toBe(points[999]);
    for (let i = 1; i < out.length; i++) {
      expect(out[i].t).toBeGreaterThan(out[i - 1].t);
    }
  });

  it('keeps a constant series small and in order', () => {
    const { points, decimated } = decimateMinMax(
      series(new Array(1000).fill(4)),
      20
    );
    expect(decimated).toBe(true);
    expect(points.length).toBeLessThanOrEqual(40);
    expect(points.every((p) => p.value === 4)).toBe(true);
  });

  it('drops non-finite values and copes with empty input and odd buckets', () => {
    const noisy = series([1, Number.NaN, 3, Number.POSITIVE_INFINITY]);
    expect(decimateMinMax(noisy, 5).points.map((p) => p.value)).toEqual([1, 3]);
    expect(decimateMinMax([], 5)).toEqual({
      points: [],
      total: 0,
      decimated: false,
    });
    expect(
      decimateMinMax(series([1, 2, 3, 4, 5]), 0).points.map((p) => p.value)
    ).toEqual([1, 5]);
    expect(
      decimateMinMax(series([3, 9, 1, 4, 5, 2]), 1).points.map((p) => p.value)
    ).toEqual([3, 2]);
  });

  it('never returns more than 2 * buckets points, whatever the series ends do', () => {
    for (const [length, buckets] of [
      [41, 20],
      [101, 20],
      [1000, 2],
      [1000, 3],
      [999, 50],
    ]) {
      const wave = Array.from({ length }, (_, i) =>
        i === 0 ? 1000 : i === length - 1 ? -1000 : (i * 37) % 11
      );
      const result = decimateMinMax(series(wave), buckets);
      expect(result.points.length).toBeLessThanOrEqual(2 * buckets);
      expect(result.decimated).toBe(true);
      expect(result.points[0].value).toBe(1000);
      expect(result.points.at(-1)?.value).toBe(-1000);
    }
  });
});
