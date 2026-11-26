// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { numberAt, stepCursor } from './cursor';

const MIN = 60_000;
const points = [0, 5, 10, 60].map((m) => ({ t: m * MIN, value: m }));
const threshold = 10 * MIN;

describe('numberAt', () => {
  it('reads the nearest value', () => {
    expect(numberAt(points, 2 * MIN, threshold)?.value).toBe(0);
    expect(numberAt(points, 3 * MIN, threshold)?.value).toBe(5);
    expect(numberAt(points, 60 * MIN, threshold)?.value).toBe(60);
  });

  it('reads nothing in a gap or far outside the series', () => {
    expect(numberAt(points, 35 * MIN, threshold)).toBeUndefined();
    expect(numberAt(points, -20 * MIN, threshold)).toBeUndefined();
    expect(numberAt([], 0, threshold)).toBeUndefined();
  });
});

describe('stepCursor', () => {
  const range = { from: 0, to: 1000 };

  it('starts at the end of the range', () => {
    expect(stepCursor('ArrowLeft', undefined, range)).toBe(1000);
    expect(stepCursor('ArrowUp', undefined, range)).toBe(1000);
  });

  it('moves by a hundredth with the arrows and a tenth with the page keys', () => {
    expect(stepCursor('ArrowLeft', 500, range)).toBe(490);
    expect(stepCursor('ArrowDown', 500, range)).toBe(490);
    expect(stepCursor('ArrowRight', 500, range)).toBe(510);
    expect(stepCursor('ArrowUp', 500, range)).toBe(510);
    expect(stepCursor('PageDown', 500, range)).toBe(400);
    expect(stepCursor('PageUp', 500, range)).toBe(600);
  });

  it('stays inside the range', () => {
    expect(stepCursor('ArrowRight', 995, range)).toBe(1000);
    expect(stepCursor('PageDown', 50, range)).toBe(0);
    expect(stepCursor('Home', 500, range)).toBe(0);
    expect(stepCursor('End', 500, range)).toBe(1000);
  });

  it('clears with Escape only when there is a cursor', () => {
    expect(stepCursor('Escape', 500, range)).toBeUndefined();
    expect(stepCursor('Escape', undefined, range)).toBeNull();
  });

  it('ignores other keys', () => {
    expect(stepCursor('a', 500, range)).toBeNull();
  });
});
