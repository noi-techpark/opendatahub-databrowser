// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQueries } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRef } from 'vue';
import { TimeRange } from '../ranges';
import { HistoryPoint, SeriesSummary } from '../rows';
import { SeriesRef } from '../seriesKey';
import { SeriesScope } from '../seriesScope';
import {
  fetchHistoryBatch,
  fetchStationsLatest,
  historyBatchUrl,
  SeriesOfStations,
  stationsLatestUrl,
} from '../timeseriesApi';
import { BatchLimits, chunkRequests, Limiter } from '../requestBatches';
import {
  historyStaleTime,
  latestStaleTime,
  retryTimeseries,
} from '../useTimeseries';

// Measured on the production API for 91 stations of air-temperature: 25
// stations of a day are about 380 KB (15 KB gzipped) in 0.2 s, of five days
// about 2 MB (80 KB gzipped) in 0.3 s; four such requests at once keep the
// page responsive. The address stays below 6 KB, under what proxies cut
export const SERIES_BATCH: BatchLimits = { maxItems: 25, maxUrlLength: 6000 };

/** What one request of the charts holds, and how to ask it again. */
export interface BatchState<T> {
  isPending: boolean;
  error: unknown;
  data?: T;
  retry: () => void;
}

/** One series of one station within the scope of its distribution. */
export interface StationSeries {
  key: string;
  scope: SeriesScope;
  ref: SeriesRef;
}

/** A station within the scope of its distribution. */
export interface ScopedStation {
  key: string;
  scope: SeriesScope;
  scode: string;
}

interface Batch<T> {
  id: string;
  scope: SeriesScope;
  members: T[];
}

// Items grouped by what their requests share, each group split into
// requests within the limits
const planBatches = <T>(
  items: readonly T[],
  groupOf: (item: T) => { id: string; scope: SeriesScope },
  urlOf: (scope: SeriesScope, part: readonly T[]) => string
): Batch<T>[] => {
  const groups = new Map<string, { scope: SeriesScope; items: T[] }>();
  for (const item of items) {
    const { id, scope } = groupOf(item);
    const group = groups.get(id) ?? { scope, items: [] };
    group.items.push(item);
    groups.set(id, group);
  }
  return [...groups].flatMap(([id, { scope, items: members }]) =>
    chunkRequests(members, (part) => urlOf(scope, part), SERIES_BATCH).map(
      (part) => ({ id, scope, members: part })
    )
  );
};

const seriesOf = ({ stype, tname, mperiod, leaf }: SeriesRef) =>
  leaf == null ? { stype, tname, mperiod } : { stype, tname, mperiod, leaf };

/** The history batches of these series over a range; exported to be tested. */
export const planHistoryBatches = (
  series: readonly StationSeries[],
  range: TimeRange
): Batch<StationSeries>[] =>
  planBatches(
    series,
    (s) => ({
      id: JSON.stringify([s.scope, seriesOf(s.ref)]),
      scope: s.scope,
    }),
    (scope, part) =>
      historyBatchUrl(
        scope,
        seriesOf(part[0]!.ref),
        part.map((s) => s.ref.scode),
        range
      )
  );

// Each member's share of the answer of the batch that asked for it
const statesOf = <T, M extends { key: string }, R>(
  batches: readonly Batch<M>[],
  results: readonly {
    isPending: boolean;
    error: unknown;
    data?: R;
    refetch: () => unknown;
  }[],
  pick: (data: R, member: M) => T | undefined
) =>
  new Map(
    batches.flatMap((batch, i) => {
      const result = results[i];
      return batch.members.map((member): [string, BatchState<T>] => [
        member.key,
        {
          isPending: result?.isPending ?? true,
          error: result?.error ?? null,
          data: result?.data == null ? undefined : pick(result.data, member),
          retry: () => void result?.refetch(),
        },
      ]);
    })
  );

/**
 * The history of many series over one range, one request per series of up
 * to 25 stations, run a few at a time. Each series reads its station's part.
 */
export const useBatchedHistories = (
  series: MaybeRef<readonly StationSeries[]>,
  range: MaybeRef<TimeRange>,
  limit: Limiter
) => {
  const batches = computed(() =>
    planHistoryBatches(toValue(series), toValue(range))
  );
  const results = useQueries({
    queries: computed(() => {
      const t = toValue(range);
      return batches.value.map((batch) => {
        const scodes = batch.members.map((s) => s.ref.scode);
        const of: SeriesOfStations = seriesOf(batch.members[0]!.ref);
        return {
          queryKey: [
            'timeseries',
            'history-batch',
            batch.id,
            scodes,
            t.from,
            t.to,
          ],
          queryFn: ({ signal }: { signal: AbortSignal }) =>
            limit(() => fetchHistoryBatch(batch.scope, of, scodes, t, signal)),
          staleTime: historyStaleTime,
          retry: retryTimeseries,
        };
      });
    }),
  });
  return computed(() =>
    statesOf<HistoryPoint[], StationSeries, Map<string, HistoryPoint[]>>(
      batches.value,
      results.value,
      (data, s) => data.get(s.ref.scode) ?? []
    )
  );
};

/**
 * The latest values of the series of many stations, one request per scope
 * of up to 25 stations, run a few at a time.
 */
export const useBatchedLatest = (
  stations: MaybeRef<readonly ScopedStation[]>,
  limit: Limiter
) => {
  const batches = computed(() =>
    planBatches(
      toValue(stations),
      (s) => ({ id: JSON.stringify(s.scope), scope: s.scope }),
      (scope, part) =>
        stationsLatestUrl(
          scope,
          part.map((s) => s.scode)
        )
    )
  );
  const results = useQueries({
    queries: computed(() =>
      batches.value.map((batch) => {
        const scodes = batch.members.map((s) => s.scode);
        return {
          queryKey: ['timeseries', 'stations-latest', batch.id, scodes],
          queryFn: ({ signal }: { signal: AbortSignal }) =>
            limit(() => fetchStationsLatest(batch.scope, scodes, signal)),
          staleTime: latestStaleTime,
          retry: retryTimeseries,
        };
      })
    ),
  });
  return computed(() =>
    statesOf<SeriesSummary[], ScopedStation, Map<string, SeriesSummary[]>>(
      batches.value,
      results.value,
      (data, s) => data.get(s.scode) ?? []
    )
  );
};
