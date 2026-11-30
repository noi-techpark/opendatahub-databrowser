// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { formatNumber, formatValue, summarizeNumbers } from './labels';

const points = [
  { t: 0, value: 41 },
  { t: 300_000, value: 12.345 },
  { t: 600_000, value: 77 },
];

describe('formatNumber', () => {
  it('rounds to two decimals by default', () => {
    expect(formatNumber(12.345, 'en')).toBe('12.35');
    expect(formatNumber(1234.5678, 'en', 0)).toBe('1,235');
  });
});

describe('formatValue', () => {
  it('rounds to two decimals and adds the unit', () => {
    expect(formatValue(12.345, '%', 'en')).toBe('12.35 %');
    expect(formatValue(1234, '', 'en')).toBe('1,234');
  });
});

describe('summarizeNumbers', () => {
  it('gives count, minimum, maximum and latest of the points in the range', () => {
    expect(summarizeNumbers(points, { from: 0, to: 600_000 })).toEqual({
      count: 3,
      min: 12.345,
      max: 77,
      latest: { t: 600_000, value: 77 },
    });
    expect(summarizeNumbers(points, { from: 0, to: 300_000 })).toMatchObject({
      count: 2,
      max: 41,
    });
  });

  it('is undefined without values in the range', () => {
    expect(summarizeNumbers(points, { from: 5e6, to: 6e6 })).toBeUndefined();
  });
});
