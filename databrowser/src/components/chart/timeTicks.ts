// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { addDays, format, getHours, getMinutes, startOfDay } from 'date-fns';
import type { TimeRange } from '@/domain/timeseries/ranges';

export interface TimeTick {
  t: number;
  label: string;
  // A day starts here: the label is the date
  major: boolean;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// Ranges are 5 days at most
const steps = [
  { minutes: 5 },
  { minutes: 10 },
  { minutes: 15 },
  { minutes: 30 },
  { minutes: 60 },
  { minutes: 120 },
  { minutes: 180 },
  { minutes: 360 },
  { minutes: 720 },
  { days: 1 },
  { days: 2 },
];

const MIN_SPACING_PX = 64;

const stepMs = (step: (typeof steps)[number]) =>
  (step.minutes ?? 0) * MIN + (step.days ?? 0) * DAY;

const isDayStart = (t: number) => startOfDay(t).getTime() === t;

// Instants on a 15 minute grid (or the step, when finer) in absolute time,
// so zones with a half or quarter hour offset get ticks too, kept where the
// local clock is on the step. The walk is in absolute time, so a daylight
// saving change cannot shift the ticks off 00, 06, 12; the first instant of a
// local day is always kept, also where its midnight does not exist
const clockTicks = (range: TimeRange, minutes: number): TimeTick[] => {
  const walk = Math.min(minutes, 15) * MIN;
  const ticks: TimeTick[] = [];
  for (let t = Math.ceil(range.from / walk) * walk; t <= range.to; t += walk) {
    const clock = getHours(t) * 60 + getMinutes(t);
    const major = isDayStart(t);
    if (!major && clock % minutes !== 0) continue;
    const label = format(t, major ? 'dd.MM' : 'HH:mm');
    // The hour repeated when the clocks go back
    if (ticks[ticks.length - 1]?.label === label) continue;
    ticks.push({ t, label, major });
  }
  return ticks;
};

const dayTicks = (range: TimeRange, days: number): TimeTick[] => {
  const ticks: TimeTick[] = [];
  let day = startOfDay(range.from).getTime();
  if (day < range.from) day = addDays(day, 1).getTime();
  for (let i = 0; day <= range.to; i++, day = addDays(day, 1).getTime()) {
    if (i % days === 0)
      ticks.push({ t: day, label: format(day, 'dd.MM'), major: true });
  }
  return ticks;
};

// Ticks on the local clock, in the browser's time zone as every date of the
// databrowser, at least 64px apart
export const timeTicks = (range: TimeRange, widthPx: number): TimeTick[] => {
  const span = range.to - range.from;
  if (!(span > 0) || !(widthPx > 0)) return [];
  const maxTicks = Math.max(2, Math.floor(widthPx / MIN_SPACING_PX));
  const step =
    steps.find((s) => span / stepMs(s) <= maxTicks) ?? steps[steps.length - 1];
  return step.days != null
    ? dayTicks(range, step.days)
    : clockTicks(range, step.minutes);
};
