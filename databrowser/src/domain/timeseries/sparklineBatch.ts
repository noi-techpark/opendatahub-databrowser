// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { TimeRange } from './ranges';
import { SeriesScope } from './seriesScope';
import { fetchSparklines, Sparkline } from './timeseriesApi';

export type LoadSparkline = (
  scope: SeriesScope,
  scode: string,
  tname: string,
  range: TimeRange,
  signal?: AbortSignal
) => Promise<Sparkline | null>;

interface Waiting {
  resolve: (sparkline: Sparkline | null) => void;
  reject: (err: unknown) => void;
  signal?: AbortSignal;
}

interface Batch {
  scope: SeriesScope;
  tname: string;
  range: TimeRange;
  waiting: Map<string, Waiting[]>;
}

export interface BatchLimits {
  // Stations of one request for a data type of 5 minutes or more
  maxStations: number;
  // Stations of one request for a faster data type, or one not seen yet:
  // a day of values every few seconds is a large response per station
  smallBatch: number;
}

const FIVE_MINUTES = 300;

// The period of a data type is the same in every scope of its station type
const periodKey = (batch: Batch) => `${batch.scope.stype}~${batch.tname}`;

const aborted = (signal?: AbortSignal) =>
  new DOMException(String(signal?.reason ?? 'aborted'), 'AbortError');

/**
 * Sparklines asked for within `wait` ms of each other, for one data type
 * and range, share requests: the rows that come on screen together, a page
 * or a scroll, cost a few requests instead of one each. A request is
 * cancelled once every cell waiting for it is gone, as when the page is left.
 */
export const createSparklineBatcher = (
  fetchMany: typeof fetchSparklines = fetchSparklines,
  wait = 150,
  limits: BatchLimits = { maxStations: 50, smallBatch: 10 }
): LoadSparkline => {
  const open = new Map<string, Batch>();
  // Smallest period seen per station type and data type, in seconds
  const periods = new Map<string, number>();

  const sendPart = async (batch: Batch, part: string[]) => {
    const live = part.flatMap((scode) =>
      batch.waiting.get(scode)!.filter((w) => !w.signal?.aborted)
    );
    if (live.length === 0) return;
    const controller = new AbortController();
    let pending = live.length;
    for (const w of live) {
      w.signal?.addEventListener('abort', () => {
        pending -= 1;
        if (pending === 0) controller.abort();
      });
    }
    try {
      const sparklines = await fetchMany(
        batch.scope,
        batch.tname,
        batch.range,
        part,
        controller.signal
      );
      const seen = [...sparklines.values()].flatMap((s) =>
        s == null ? [] : [s.period]
      );
      if (seen.length > 0) {
        periods.set(periodKey(batch), Math.min(...seen));
      }
      // A waiter that was aborted is settled already and ignores this
      for (const scode of part) {
        for (const w of batch.waiting.get(scode)!) {
          w.resolve(sparklines.get(scode) ?? null);
        }
      }
    } catch (err) {
      for (const w of live) w.reject(err);
    }
  };

  const send = async (key: string) => {
    const batch = open.get(key);
    open.delete(key);
    if (batch == null) return;
    const scodes = [...batch.waiting.keys()];
    const period = periods.get(periodKey(batch)) ?? 0;
    const size =
      period >= FIVE_MINUTES ? limits.maxStations : limits.smallBatch;
    const parts: string[][] = [];
    for (let i = 0; i < scodes.length; i += size) {
      parts.push(scodes.slice(i, i + size));
    }
    await Promise.all(parts.map((part) => sendPart(batch, part)));
  };

  return (scope, scode, tname, range, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(aborted(signal));
        return;
      }
      const key = JSON.stringify([scope, tname, range.from, range.to]);
      let batch = open.get(key);
      if (batch == null) {
        batch = { scope, tname, range, waiting: new Map() };
        open.set(key, batch);
        setTimeout(() => send(key), wait);
      }
      signal?.addEventListener('abort', () => reject(aborted(signal)), {
        once: true,
      });
      const waiting = batch.waiting.get(scode) ?? [];
      waiting.push({ resolve, reject, signal });
      batch.waiting.set(scode, waiting);
    });
};

export const loadSparkline = createSparklineBatcher();
