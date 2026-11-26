// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { NumberSeries } from './types';

export interface LinearScale {
  lo: number;
  hi: number;
  step: number;
  ticks: number[];
}

// Decimals a tick label needs for this step: 0.25 has 2, 50 has none
export const decimalsOf = (step: number): number => {
  for (let d = 0; d < 12; d++) {
    const scaled = step * 10 ** d;
    if (Math.abs(scaled - Math.round(scaled)) < 1e-9 * scaled) return d;
  }
  return 12;
};

const NICE = [1, 2, 2.5, 5, 10];

const fallback: LinearScale = { lo: 0, hi: 1, step: 0.5, ticks: [0, 0.5, 1] };

const scaleOf = (lo: number, step: number, intervals: number): LinearScale => {
  const decimals = decimalsOf(step);
  const round = (v: number) => Number(v.toFixed(decimals));
  const ticks = Array.from({ length: intervals + 1 }, (_, i) =>
    round(lo + i * step)
  );
  return { lo: ticks[0], hi: ticks[intervals], step, ticks };
};

const opened = (min: number, max: number) => {
  if (min !== max) return { min, max };
  const pad = min === 0 ? 1 : Math.abs(min) * 0.1;
  return { min: min - pad, max: max + pad };
};

// Ticks on 1, 2, 2.5 or 5 times a power of ten, about `count` of them,
// covering min and max
export const niceScale = (
  min: number,
  max: number,
  count: number
): LinearScale => {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    return fallback;
  }
  const span = opened(min, max);
  const raw = (span.max - span.min) / Math.max(1, count);
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = (NICE.find((n) => n >= raw / magnitude) ?? 10) * magnitude;
  const lo = Math.floor(span.min / step) * step;
  const intervals = Math.round((Math.ceil(span.max / step) * step - lo) / step);
  return scaleOf(lo, step, Math.max(1, intervals));
};

// The smallest nice step that covers min and max in exactly `intervals`
// steps, so a second axis puts its ticks on the gridlines of the first
export const alignedScale = (
  min: number,
  max: number,
  intervals: number
): LinearScale => {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    return fallback;
  }
  const span = opened(min, max);
  const raw = (span.max - span.min) / intervals;
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  // Floor rounding can cost a step or two; a few magnitudes always cover it
  let magnitude = 10 ** Math.floor(Math.log10(raw));
  for (let round = 0; round < 3; round++, magnitude *= 10) {
    for (const n of NICE) {
      const step = n * magnitude;
      const lo = Math.floor(span.min / step) * step;
      if (lo + intervals * step >= span.max - step * 1e-9) {
        return scaleOf(lo, step, intervals);
      }
    }
  }
  return niceScale(min, max, intervals);
};

// A positive series whose minimum is closer to zero than its own spread
// starts at zero, so a level is not read as a swing
export const floorAtZero = (min: number, max: number): number =>
  min >= 0 && min <= (max - min) * 0.5 ? 0 : min;

export const MAX_UNITS = 2;

export interface UnitGroups {
  // In order of first appearance: the first takes the left axis, the second
  // the right one
  units: string[];
  // Series of a further unit, which this chart does not draw
  hidden: NumberSeries[];
}

export const groupByUnit = (series: readonly NumberSeries[]): UnitGroups => {
  const units: string[] = [];
  for (const s of series) {
    if (units.length < MAX_UNITS && !units.includes(s.unit)) units.push(s.unit);
  }
  return {
    units,
    hidden: series.filter((s) => !units.includes(s.unit)),
  };
};
