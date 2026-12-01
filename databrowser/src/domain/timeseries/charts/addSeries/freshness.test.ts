// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { freshnessOf, STALE_AFTER_MS } from './freshness';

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
    const year55174 = Date.UTC(55174, 0, 1);
    expect(freshnessOf(year55174, NOW)).toEqual({
      time: year55174,
      age: 0,
      ahead: true,
      stale: false,
    });
  });

  it('calls a series without a time stale', () => {
    expect(freshnessOf(undefined, NOW)).toEqual({ ahead: false, stale: true });
    expect(freshnessOf(Number.NaN, NOW).stale).toBe(true);
  });
});
