// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfMonth,
  format,
  getISODay,
  parseISO,
} from 'date-fns';
import type { ServiceDatesLens } from '../api/types';

export interface ServiceDay {
  iso: string;
  day: number;
  runs: boolean;
  added: boolean;
  removed: boolean;
}

export interface ServiceMonth {
  key: string;
  start: Date;
  // Empty cells before the first day in a week that starts on Monday
  offset: number;
  days: ServiceDay[];
}

// Month grids from the first to the last date the service runs or is
// removed on: a list of dates hides the weekday pattern and the gaps
export const serviceMonths = (lens: ServiceDatesLens): ServiceMonth[] => {
  const all = [...lens.dates, ...lens.removed].sort();
  if (all.length === 0) return [];
  const runs = new Set(lens.dates);
  const added = new Set(lens.added);
  const removed = new Set(lens.removed);
  return eachMonthOfInterval({
    start: parseISO(all[0]),
    end: parseISO(all[all.length - 1]),
  }).map((start) => ({
    key: format(start, 'yyyy-MM'),
    start,
    offset: getISODay(start) - 1,
    days: eachDayOfInterval({ start, end: endOfMonth(start) }).map((date) => {
      const iso = format(date, 'yyyy-MM-dd');
      return {
        iso,
        day: date.getDate(),
        runs: runs.has(iso),
        added: added.has(iso),
        removed: removed.has(iso),
      };
    }),
  }));
};
