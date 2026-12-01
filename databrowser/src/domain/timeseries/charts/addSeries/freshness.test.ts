// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { freshnessOf, PLAUSIBLE_AHEAD_MS, STALE_AFTER_MS } from './freshness';

const NOW = Date.UTC(2026, 11, 1, 16);

describe('freshnessOf', () => {
  it('is fresh within a day and stale beyond it', () => {
    expect(freshnessOf(NOW - 10 * 60_000, NOW)).toEqual({
      time: NOW - 600_000,
      age: 600_000,
      ahead: false,
      stale: false,
    });
    expect(freshnessOf(NOW - STALE_AFTER_MS, NOW).stale).toBe(false);
    expect(freshnessOf(NOW - STALE_AFTER_MS - 1, NOW).stale).toBe(true);
  });

  it('clamps a time ahead of now to an age of zero and keeps the time', () => {
    const tomorrow = NOW + 86_400_000;
    expect(freshnessOf(tomorrow, NOW)).toEqual({
      time: tomorrow,
      age: 0,
      ahead: true,
      stale: false,
    });
    expect(freshnessOf(NOW + PLAUSIBLE_AHEAD_MS, NOW).stale).toBe(false);
  });

  it('calls a time more than three days ahead implausible, so stale', () => {
    expect(freshnessOf(NOW + PLAUSIBLE_AHEAD_MS + 1, NOW).stale).toBe(true);
    const year2183 = Date.UTC(2183, 0, 1);
    expect(freshnessOf(year2183, NOW)).toEqual({
      time: year2183,
      age: 0,
      ahead: true,
      stale: true,
    });
  });

  it('calls a series without a time stale', () => {
    expect(freshnessOf(undefined, NOW)).toEqual({ ahead: false, stale: true });
    expect(freshnessOf(Number.NaN, NOW).stale).toBe(true);
  });
});
