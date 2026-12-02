// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { isValid, parseISO } from 'date-fns';

// Both ends in milliseconds since the epoch
export interface TimeRange {
  from: number;
  to: number;
}

export const rangePresetIds = [
  '24h',
  '3d',
  '5d',
  'next24h',
  'around24h',
] as const;

export type RangePresetId = (typeof rangePresetIds)[number];

// A forecast has future valid times, so it gets presets that reach past now
export const futurePresetIds: readonly RangePresetId[] = [
  'next24h',
  'around24h',
];

export type RangeSelection =
  | { kind: 'preset'; id: RangePresetId }
  | { kind: 'custom'; from: number; to: number };

const HOUR = 3_600_000;

const DAY = 24 * HOUR;

// The timeseries API (HistoryLimit of the mobility API) refuses a history
// request that spans more days than the plan of its caller allows, with 429
// "You have exceeded the date range limit of 5 days". Its production and
// testing settings (NINJA_QUOTA_HISTORY_*) give 5 days without token or
// Referer, 100 with a Referer, 1000 with a token, none to a paid plan's role.
// A browser may send no Referer, so a person who is not signed in gets 5 days
export const MAX_RANGE_DAYS = 5;

// The span of one request of a signed-in person, whose plan may be the
// smallest; a longer range is asked in consecutive windows of it
export const SIGNED_IN_WINDOW_DAYS = 1000;

/** The days a range may span, null for no limit. */
export type RangeLimit = number | null;

export const rangeLimit = (signedIn: boolean): RangeLimit =>
  signedIn ? null : MAX_RANGE_DAYS;

const presetResolvers: Record<RangePresetId, (now: number) => TimeRange> = {
  '24h': (now) => ({ from: now - 24 * HOUR, to: now }),
  '3d': (now) => ({ from: now - 72 * HOUR, to: now }),
  '5d': (now) => ({ from: now - 120 * HOUR, to: now }),
  next24h: (now) => ({ from: now, to: now + 24 * HOUR }),
  around24h: (now) => ({ from: now - 24 * HOUR, to: now + 24 * HOUR }),
};

export const resolvePreset = (id: RangePresetId, now: number): TimeRange =>
  presetResolvers[id](now);

export const resolveSelection = (
  selection: RangeSelection,
  now: number
): TimeRange =>
  selection.kind === 'preset'
    ? resolvePreset(selection.id, now)
    : { from: selection.from, to: selection.to };

export const presetsFor = (options: { forecast: boolean }): RangePresetId[] =>
  rangePresetIds.filter(
    (id) => options.forecast || !futurePresetIds.includes(id)
  );

const isPresetId = (token: string): token is RangePresetId =>
  (rangePresetIds as readonly string[]).includes(token);

// Without a zone the same text means different times in different browsers
const hasZone = (text: string) => /(Z|[+-]\d{2}(:?\d{2})?)$/.test(text);

// ISO 8601 date and time with a zone, `T` or a space between them
export const parseZonedInstant = (text: string): number | undefined => {
  if (!/[T ]/.test(text) || !hasZone(text)) return undefined;
  const date = parseISO(text);
  return isValid(date) ? date.getTime() : undefined;
};

const isInstant = (ms: number) => Number.isFinite(ms) && isValid(new Date(ms));

// Minute precision when the instant is on a minute, as in a date input
const formatInstant = (ms: number): string => {
  const iso = new Date(ms).toISOString();
  return ms % 60_000 === 0 ? `${iso.slice(0, 16)}Z` : iso;
};

// `24h`, `3d`, ... or `<from>~<to>` in UTC; null for a custom range that
// would not read back
export const selectionToken = (selection: RangeSelection): string | null => {
  if (selection.kind === 'preset') return selection.id;
  const { from, to } = selection;
  return isInstant(from) && isInstant(to) && from < to
    ? `${formatInstant(from)}~${formatInstant(to)}`
    : null;
};

export const parseSelectionToken = (
  token: string | null | undefined
): RangeSelection | undefined => {
  if (token == null) return undefined;
  if (isPresetId(token)) return { kind: 'preset', id: token };
  const parts = token.split('~');
  if (parts.length !== 2) return undefined;
  const from = parseZonedInstant(parts[0]);
  const to = parseZonedInstant(parts[1]);
  return from == null || to == null || to <= from
    ? undefined
    : { kind: 'custom', from, to };
};

export type RangeRefusal = 'invalid' | 'too-long';

export type RangeCheck = { ok: true } | { ok: false; reason: RangeRefusal };

export const checkRange = (range: TimeRange, limit: RangeLimit): RangeCheck => {
  if (
    !Number.isFinite(range.from) ||
    !Number.isFinite(range.to) ||
    range.to <= range.from
  ) {
    return { ok: false, reason: 'invalid' };
  }
  return limit != null && range.to - range.from > limit * DAY
    ? { ok: false, reason: 'too-long' }
    : { ok: true };
};

// A range over the limit keeps its end, the latest values being the ones
// asked for, and starts as late as the limit needs
export const clampRange = (
  range: TimeRange,
  limit: RangeLimit
): { range: TimeRange; clamped: boolean } =>
  limit == null || checkRange(range, limit).ok || range.to <= range.from
    ? { range, clamped: false }
    : { range: { from: range.to - limit * DAY, to: range.to }, clamped: true };

/**
 * A range cut, oldest first, into consecutive windows of at most `days`. The
 * API reads a window from its start up to, not including, its end, so no
 * value falls into two.
 */
export const rangeWindows = (range: TimeRange, days: number): TimeRange[] => {
  const span = days * DAY;
  const windows: TimeRange[] = [];
  for (let from = range.from; from < range.to; from += span) {
    windows.push({ from, to: Math.min(from + span, range.to) });
  }
  return windows;
};

// "Now" on the minute: a range resolved twice within a minute asks for the
// same rows and keeps its cached response and its address
export const currentMinute = (): number =>
  Math.floor(Date.now() / 60_000) * 60_000;
