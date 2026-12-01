// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// A series is stale when its last value is older than a day; the API keeps
// no expected interval per series, so one threshold holds for all
export const STALE_AFTER_MS = 24 * 60 * 60 * 1000;

// Forecasts reach a day or two ahead; further out the clock is wrong, as for
// the rows dated 2183 and later
export const PLAUSIBLE_AHEAD_MS = 3 * 24 * 60 * 60 * 1000;

export interface Freshness {
  // The time of the last value as the API gives it
  time?: number;
  // Milliseconds since then, zero for a time ahead of now
  age?: number;
  // The time lies ahead of now: a forecast, or a clock that is wrong
  ahead: boolean;
  // Older than a day, without a time, or implausibly far ahead
  stale: boolean;
}

/**
 * How fresh a last value is. The API cannot filter or order by time, so this
 * is computed here. A time ahead of now has its age clamped to zero and
 * counts as fresh up to three days ahead; a series without a time is stale,
 * since nothing shows it is not.
 */
export const freshnessOf = (
  time: number | undefined,
  now: number
): Freshness => {
  if (time == null || !Number.isFinite(time)) {
    return { ahead: false, stale: true };
  }
  const age = Math.max(0, now - time);
  return {
    time,
    age,
    ahead: time > now,
    stale: age > STALE_AFTER_MS || time - now > PLAUSIBLE_AHEAD_MS,
  };
};
