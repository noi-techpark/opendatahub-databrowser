// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  alignedScale,
  decimalsOf,
  floorAtZero,
  groupByUnit,
  niceScale,
} from './scales';
import type { NumberSeries } from './types';

describe('niceScale', () => {
  it('puts ticks on 1, 2, 2.5 or 5 times a power of ten', () => {
    expect(niceScale(0, 97, 4)).toEqual({
      lo: 0,
      hi: 100,
      step: 25,
      ticks: [0, 25, 50, 75, 100],
    });
    expect(niceScale(12.3, 18.9, 4).ticks).toEqual([12, 14, 16, 18, 20]);
  });

  it('keeps decimal ticks exact', () => {
    expect(niceScale(0, 1, 4).ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(niceScale(0.1, 0.7, 5).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });

  it('opens a constant series around its value', () => {
    const scale = niceScale(50, 50, 4);
    expect(scale.lo).toBeLessThan(50);
    expect(scale.hi).toBeGreaterThan(50);
  });

  it('falls back to 0 to 1 without values', () => {
    expect(niceScale(Infinity, -Infinity, 4)).toMatchObject({ lo: 0, hi: 1 });
  });
});

describe('alignedScale', () => {
  it('covers the values in exactly the given number of steps', () => {
    for (const [min, max] of [
      [0, 296],
      [12, 13.4],
      [-40, 7],
      [980, 1020],
    ]) {
      const scale = alignedScale(min, max, 4);
      expect(scale.ticks).toHaveLength(5);
      expect(scale.lo).toBeLessThanOrEqual(min);
      expect(scale.hi).toBeGreaterThanOrEqual(max);
    }
  });

  it('ends with values at the limits of a double', () => {
    for (const scale of [
      alignedScale(-1.7e308, 1.7e308, 4),
      alignedScale(1.6e308, 1.7e308, 4),
      niceScale(-1.7e308, 1.7e308, 4),
    ]) {
      expect(scale.ticks.every(Number.isFinite)).toBe(true);
    }
  });

  it('takes the smallest nice step that fits', () => {
    expect(alignedScale(0, 296, 4).ticks).toEqual([0, 100, 200, 300, 400]);
    expect(alignedScale(0, 290, 3).ticks).toEqual([0, 100, 200, 300]);
  });
});

describe('floorAtZero', () => {
  it('starts a positive series near zero at zero', () => {
    expect(floorAtZero(25, 100)).toBe(0);
  });

  it('keeps a series far from zero or below it as it is', () => {
    expect(floorAtZero(980, 1020)).toBe(980);
    expect(floorAtZero(-7, 12)).toBe(-7);
  });
});

describe('decimalsOf', () => {
  it('counts the decimals a step needs', () => {
    expect([50, 2.5, 0.25, 0.2, 0.005].map(decimalsOf)).toEqual([
      0, 1, 2, 1, 3,
    ]);
  });
});

const series = (key: string, unit: string): NumberSeries => ({
  key,
  kind: 'number',
  label: key,
  unit,
  period: 300,
  points: [],
});

describe('groupByUnit', () => {
  it('gives the first two units an axis each, in order of appearance', () => {
    const groups = groupByUnit([
      series('a', '%'),
      series('b', ''),
      series('c', '%'),
    ]);
    expect(groups.units).toEqual(['%', '']);
    expect(groups.hidden).toEqual([]);
  });

  it('leaves out every series of a third unit', () => {
    const groups = groupByUnit([
      series('a', '%'),
      series('b', '°C'),
      series('c', 'µg/m³'),
      series('d', '%'),
      series('e', 'µg/m³'),
    ]);
    expect(groups.units).toEqual(['%', '°C']);
    expect(groups.hidden.map((s) => s.key)).toEqual(['c', 'e']);
  });
});
