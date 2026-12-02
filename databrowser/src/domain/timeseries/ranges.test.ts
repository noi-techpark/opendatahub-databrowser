// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';
import {
  checkRange,
  clampRange,
  currentMinute,
  MAX_RANGE_DAYS,
  parseSelectionToken,
  presetsFor,
  rangeLimit,
  rangeWindows,
  resolvePreset,
  resolveSelection,
  selectionToken,
} from './ranges';

const NOW = Date.UTC(2026, 10, 26, 12, 0, 0);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe('resolvePreset', () => {
  it.each([
    ['24h', NOW - DAY, NOW],
    ['3d', NOW - 3 * DAY, NOW],
    ['5d', NOW - 5 * DAY, NOW],
    ['next24h', NOW, NOW + DAY],
    ['around24h', NOW - DAY, NOW + DAY],
  ] as const)('%s', (id, from, to) => {
    expect(resolvePreset(id, NOW)).toEqual({ from, to });
  });
});

describe('presetsFor', () => {
  it('offers the future presets only with a forecast', () => {
    expect(presetsFor({ forecast: false })).toEqual(['24h', '3d', '5d']);
    expect(presetsFor({ forecast: true })).toEqual([
      '24h',
      '3d',
      '5d',
      'next24h',
      'around24h',
    ]);
  });
});

describe('selection tokens', () => {
  it('writes a preset as its id and reads it back', () => {
    const selection = { kind: 'preset', id: '3d' } as const;
    expect(selectionToken(selection)).toBe('3d');
    expect(parseSelectionToken('3d')).toEqual(selection);
  });

  it('writes a custom range in UTC and round-trips it', () => {
    const selection = {
      kind: 'custom',
      from: Date.UTC(2026, 10, 25, 10, 0),
      to: Date.UTC(2026, 10, 26, 10, 30),
    } as const;
    expect(selectionToken(selection)).toBe(
      '2026-11-25T10:00Z~2026-11-26T10:30Z'
    );
    expect(parseSelectionToken(selectionToken(selection))).toEqual(selection);
  });

  it('keeps seconds when the instant is not on a minute', () => {
    const selection = {
      kind: 'custom',
      from: Date.UTC(2026, 10, 25, 10, 0, 7),
      to: Date.UTC(2026, 10, 25, 11, 0),
    } as const;
    expect(selectionToken(selection)).toBe(
      '2026-11-25T10:00:07.000Z~2026-11-25T11:00Z'
    );
    expect(parseSelectionToken(selectionToken(selection))).toEqual(selection);
  });

  it('writes no token for a custom range that would not read back', () => {
    for (const [from, to] of [
      [Number.NaN, 1000],
      [0, Number.POSITIVE_INFINITY],
      [1e20, 2e20],
      [5000, 5000],
      [5000, 1000],
    ]) {
      expect(() => selectionToken({ kind: 'custom', from, to })).not.toThrow();
      expect(selectionToken({ kind: 'custom', from, to })).toBeNull();
    }
  });

  it('reads an offset', () => {
    expect(
      parseSelectionToken('2026-11-25T11:00+01:00~2026-11-25T12:00+01:00')
    ).toEqual({
      kind: 'custom',
      from: Date.UTC(2026, 10, 25, 10),
      to: Date.UTC(2026, 10, 25, 11),
    });
  });

  it.each([
    null,
    undefined,
    '',
    '7d',
    'nonsense',
    '2026-11-25T10:00Z',
    '2026-11-25T10:00Z~',
    '2026-11-26T10:00Z~2026-11-25T10:00Z',
    '2026-11-25T10:00Z~2026-11-25T10:00Z',
    '2026-11-25T10:00~2026-11-26T10:00',
    '2026-11-25~2026-11-26',
    '2026-11-25 10:00~2026-11-26 10:00',
    '2026-13-45T10:00Z~2026-13-46T10:00Z',
    'a~b~c',
  ])('refuses %j', (token) => {
    expect(parseSelectionToken(token)).toBeUndefined();
  });
});

describe('resolveSelection', () => {
  it('resolves presets against now and keeps custom ranges', () => {
    expect(resolveSelection({ kind: 'preset', id: '24h' }, NOW)).toEqual({
      from: NOW - DAY,
      to: NOW,
    });
    expect(
      resolveSelection({ kind: 'custom', from: 1000, to: 2000 }, NOW)
    ).toEqual({ from: 1000, to: 2000 });
  });
});

describe('rangeLimit', () => {
  it('is 5 days for a person who is not signed in, none for one who is', () => {
    expect(rangeLimit(false)).toBe(MAX_RANGE_DAYS);
    expect(MAX_RANGE_DAYS).toBe(5);
    expect(rangeLimit(true)).toBeNull();
  });
});

describe('checkRange', () => {
  const span = (ms: number) => ({ from: NOW - ms, to: NOW });

  it('lets a person who is not signed in ask for 5 days, not more', () => {
    expect(checkRange(span(5 * DAY), 5)).toEqual({ ok: true });
    expect(checkRange(span(5 * DAY + 1), 5)).toEqual({
      ok: false,
      reason: 'too-long',
    });
    expect(checkRange(span(90 * DAY), 5)).toEqual({
      ok: false,
      reason: 'too-long',
    });
  });

  it('lets any span through without a limit', () => {
    expect(checkRange(span(3000 * DAY), null)).toEqual({ ok: true });
  });

  it('checks the span, not the age: a past window of 3 days is fine', () => {
    expect(
      checkRange({ from: NOW - 100 * DAY, to: NOW - 97 * DAY }, 5)
    ).toEqual({ ok: true });
  });

  it('refuses an empty, reversed or non-finite range, with or without a limit', () => {
    for (const range of [
      { from: NOW, to: NOW },
      { from: NOW, to: NOW - 1 },
      { from: Number.NaN, to: NOW },
    ]) {
      expect(checkRange(range, 5)).toEqual({ ok: false, reason: 'invalid' });
      expect(checkRange(range, null)).toEqual({
        ok: false,
        reason: 'invalid',
      });
    }
  });
});

describe('clampRange', () => {
  const to = Date.UTC(2026, 10, 26, 12);

  it('keeps a range within the limit', () => {
    const range = { from: to - 72 * HOUR, to };
    expect(clampRange(range, 5)).toEqual({ range, clamped: false });
  });

  it('cuts the start of a longer range to 5 days before its end', () => {
    expect(clampRange({ from: to - 30 * DAY, to }, 5)).toEqual({
      range: { from: to - 5 * DAY, to },
      clamped: true,
    });
  });

  it('keeps a long range without a limit', () => {
    const range = { from: to - 400 * DAY, to };
    expect(clampRange(range, null)).toEqual({ range, clamped: false });
  });

  it('leaves an invalid range to be refused', () => {
    const range = { from: to, to: to - 1 };
    expect(clampRange(range, 5)).toEqual({ range, clamped: false });
  });
});

describe('rangeWindows', () => {
  const from = Date.UTC(2020, 0, 1, 6, 30);

  it('keeps a range within the window whole', () => {
    const range = { from, to: from + 1000 * DAY };
    expect(rangeWindows(range, 1000)).toEqual([range]);
  });

  it('cuts a longer range into consecutive windows, oldest first, the last one short', () => {
    const to = from + 2500 * DAY;
    expect(rangeWindows({ from, to }, 1000)).toEqual([
      { from, to: from + 1000 * DAY },
      { from: from + 1000 * DAY, to: from + 2000 * DAY },
      { from: from + 2000 * DAY, to },
    ]);
  });

  it('has no window for an empty range', () => {
    expect(rangeWindows({ from, to: from }, 1000)).toEqual([]);
  });
});

describe('currentMinute', () => {
  it('is now, on the minute', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.UTC(2026, 10, 26, 12, 34, 56, 789));
    expect(currentMinute()).toBe(Date.UTC(2026, 10, 26, 12, 34));
    vi.useRealTimers();
  });
});
