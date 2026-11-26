// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { bandSegments, bandTintIndex, labelFits, segmentAt } from './bands';
import type { StringPoint } from './types';

const MIN = 60_000;
const at = (minutes: number, value: string): StringPoint => ({
  t: minutes * MIN,
  value,
});
const range = { from: 0, to: 600 * MIN };

describe('bandSegments', () => {
  it('holds a value until the next one and merges repeated values', () => {
    const points = [at(0, 'LOW'), at(30, 'LOW'), at(60, 'HIGH'), at(90, 'LOW')];
    expect(bandSegments(points, 1800, range)).toEqual([
      { from: 0, to: 60 * MIN, value: 'LOW' },
      { from: 60 * MIN, to: 90 * MIN, value: 'HIGH' },
      { from: 90 * MIN, to: 120 * MIN, value: 'LOW' },
    ]);
  });

  it('leaves a gap where values are missing', () => {
    const points = [0, 30, 60, 90, 300, 330].map((m) => at(m, 'LOW'));
    expect(bandSegments(points, 1800, range)).toEqual([
      { from: 0, to: 120 * MIN, value: 'LOW' },
      { from: 300 * MIN, to: 360 * MIN, value: 'LOW' },
    ]);
  });

  it('clips the segments to the range', () => {
    const points = Array.from({ length: 25 }, (_, i) => {
      const m = -60 + i * 30;
      return at(m, m < 300 ? 'HIGH' : 'LOW');
    });
    expect(bandSegments(points, 1800, range)).toEqual([
      { from: 0, to: 300 * MIN, value: 'HIGH' },
      { from: 300 * MIN, to: 600 * MIN, value: 'LOW' },
    ]);
  });

  it('is empty without points', () => {
    expect(bandSegments([], 1800, range)).toEqual([]);
  });
});

describe('bandTintIndex', () => {
  it('orders the values by name, whatever order they come in', () => {
    const a = bandTintIndex([
      { from: 0, to: 1, value: 'MEDIUM' },
      { from: 1, to: 2, value: 'HIGH' },
      { from: 2, to: 3, value: 'LOW' },
    ]);
    const b = bandTintIndex([
      { from: 0, to: 1, value: 'LOW' },
      { from: 1, to: 2, value: 'MEDIUM' },
      { from: 2, to: 3, value: 'HIGH' },
    ]);
    expect([...a]).toEqual([...b]);
    expect(a.get('HIGH')).toBe(0);
  });
});

describe('labelFits', () => {
  it('writes the label only in a segment wide enough for it', () => {
    expect(labelFits(60, 'MEDIUM', 7.5)).toBe(true);
    expect(labelFits(50, 'MEDIUM', 7.5)).toBe(false);
  });
});

describe('segmentAt', () => {
  const segments = [
    { from: 0, to: 10, value: 'LOW' },
    { from: 10, to: 20, value: 'HIGH' },
    { from: 30, to: 40, value: 'LOW' },
  ];

  it('finds the segment holding the time, the later one at a boundary', () => {
    expect(segmentAt(segments, 5)?.value).toBe('LOW');
    expect(segmentAt(segments, 10)?.value).toBe('HIGH');
  });

  it('reads the end of the last segment and nothing in a gap', () => {
    expect(segmentAt(segments, 40)?.value).toBe('LOW');
    expect(segmentAt(segments, 25)).toBeUndefined();
  });
});
