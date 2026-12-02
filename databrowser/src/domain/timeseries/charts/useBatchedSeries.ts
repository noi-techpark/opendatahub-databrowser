// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  skipToken,
  useQueries,
  useQueryClient,
  type QueryKey,
} from '@tanstack/vue-query';
import { computed, toValue, watch, type MaybeRef } from 'vue';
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

/** The request that holds a member, asked again as a whole. */
export interface BatchRetry {
  id: string;
  isFetching: boolean;
  run: () => void;
}

/** A member's share of the requests of the charts. */
export interface BatchState<T> {
  // Nothing to show yet, and nothing failed
  isPending: boolean;
  // Its request is being asked, while what it had stays shown
  isFetching: boolean;
  error: unknown;
  data?: T;
  // Set while its request failed
  retry?: BatchRetry;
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

/** One request: stations of one group, which shares the rest of the request. */
export interface Batch<G> {
  id: string;
  groupId: string;
  group: G;
  codes: string[];
}

// A station of a group, however many items of the page show it
interface Member<G> {
  id: string;
  groupId: string;
  group: G;
  code: string;
}

type UrlOf<G, C> = (group: G, codes: readonly string[], context: C) => string;

const memberId = (groupId: string, code: string) =>
  JSON.stringify([groupId, code]);

// Members grouped by what their requests share, each group split into
// requests within the limits
const planBatches = <G>(
  members: readonly Member<G>[],
  urlOf: (group: G, codes: readonly string[]) => string
): Batch<G>[] => {
  const groups = new Map<string, { group: G; codes: string[] }>();
  for (const { groupId, group, code } of members) {
    const entry = groups.get(groupId) ?? { group, codes: [] };
    entry.codes.push(code);
    groups.set(groupId, entry);
  }
  return [...groups].flatMap(([groupId, { group, codes }]) =>
    chunkRequests(codes, (part) => urlOf(group, part), SERIES_BATCH).map(
      (part) => ({
        id: JSON.stringify([groupId, part]),
        groupId,
        group,
        codes: part,
      })
    )
  );
};

// A request keeps its stations while one of them still waits for it, so
// adding, removing or moving a series never changes another request; only
// stations no request holds are planned anew
const keepBatches = <G>(
  previous: readonly Batch<G>[],
  needed: readonly Member<G>[],
  urlOf: (group: G, codes: readonly string[]) => string
): Batch<G>[] => {
  const waiting = new Set(needed.map((m) => m.id));
  const kept = previous.filter((batch) =>
    batch.codes.some((code) => waiting.has(memberId(batch.groupId, code)))
  );
  const held = new Set(
    kept.flatMap((batch) =>
      batch.codes.map((code) => memberId(batch.groupId, code))
    )
  );
  return [
    ...kept,
    ...planBatches(
      needed.filter((m) => !held.has(m.id)),
      urlOf
    ),
  ];
};

interface BatchedSpec<G, C, I extends { key: string }, E> {
  // Names the query keys of the stations and of the requests
  name: string;
  items: MaybeRef<readonly I[]>;
  // What else every answer depends on, such as the range
  context: MaybeRef<C>;
  groupOf: (item: I) => G;
  codeOf: (item: I) => string;
  urlOf: UrlOf<G, C>;
  fetch: (
    group: G,
    codes: readonly string[],
    context: C,
    signal: AbortSignal
  ) => Promise<Map<string, E[]>>;
  staleTime: number;
  limit: Limiter;
}

/**
 * Items asked in requests of many stations at once, each station's answer
 * then cached on its own. A request asks only for stations whose answer is
 * missing or stale, so a change of the items asks nothing again of what is
 * there, and each item reads its station's answer by key.
 */
const useBatched = <G, C, I extends { key: string }, E>(
  spec: BatchedSpec<G, C, I, E>
) => {
  const client = useQueryClient();
  const cache = client.getQueryCache();
  const queryOf = (queryKey: QueryKey) => cache.find({ queryKey, exact: true });

  const members = computed(() =>
    toValue(spec.items).map((item) => {
      const group = spec.groupOf(item);
      const groupId = JSON.stringify(group);
      const code = spec.codeOf(item);
      return {
        key: item.key,
        id: memberId(groupId, code),
        groupId,
        group,
        code,
      };
    })
  );
  const unique = computed(() => [
    ...new Map(members.value.map((m) => [m.id, m])).values(),
  ]);

  const memberKey = (m: { groupId: string; code: string }): QueryKey => [
    'timeseries',
    `${spec.name}-station`,
    m.groupId,
    m.code,
    toValue(spec.context),
  ];
  const batchKey = (batch: Batch<G>): QueryKey => [
    'timeseries',
    `${spec.name}-batch`,
    batch.groupId,
    batch.codes,
    toValue(spec.context),
  ];

  // Observed to keep each station's answer cached and to notice it go
  // stale; a station is never asked on its own
  const memberResults = useQueries({
    queries: computed(() =>
      unique.value.map((m) => ({
        queryKey: memberKey(m),
        queryFn: skipToken,
        staleTime: spec.staleTime,
      }))
    ),
    shallow: true,
  });

  const needed = computed(() => {
    void memberResults.value;
    return unique.value.filter(
      (m) => queryOf(memberKey(m))?.isStaleByTime(spec.staleTime) ?? true
    );
  });

  const batches = computed<Batch<G>[]>((previous) =>
    keepBatches(previous ?? [], needed.value, (group, codes) =>
      spec.urlOf(group, codes, toValue(spec.context))
    )
  );

  const batchResults = useQueries({
    queries: computed(() => {
      const context = toValue(spec.context);
      return batches.value.map((batch) => ({
        queryKey: batchKey(batch),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          spec.limit(() =>
            spec.fetch(batch.group, batch.codes, context, signal)
          ),
        staleTime: spec.staleTime,
        retry: retryTimeseries,
      }));
    }),
    shallow: true,
  });

  // Each answer of a request becomes its stations' own
  watch(
    () => batchResults.value.map((r) => r.dataUpdatedAt),
    () => {
      for (const batch of batches.value) {
        const state = queryOf(batchKey(batch))?.state;
        const data = state?.data as Map<string, E[]> | undefined;
        if (state == null || data == null) continue;
        for (const code of batch.codes) {
          const key = memberKey({ groupId: batch.groupId, code });
          const held = queryOf(key)?.state.dataUpdatedAt ?? -1;
          if (held >= state.dataUpdatedAt) continue;
          client.setQueryData(key, data.get(code) ?? [], {
            updatedAt: state.dataUpdatedAt,
          });
        }
      }
    },
    { immediate: true }
  );

  return computed<Map<string, BatchState<E[]>>>((previous) => {
    void memberResults.value;
    void batchResults.value;
    const requestOf = new Map<string, { error: unknown; retry: BatchRetry }>();
    for (const batch of batches.value) {
      const state = queryOf(batchKey(batch))?.state;
      const request = {
        error: state?.status === 'error' ? state.error : null,
        retry: {
          id: batch.id,
          isFetching: state == null || state.fetchStatus !== 'idle',
          run: () =>
            void client.refetchQueries({
              queryKey: batchKey(batch),
              exact: true,
            }),
        },
      };
      for (const code of batch.codes) {
        requestOf.set(memberId(batch.groupId, code), request);
      }
    }
    return new Map(
      members.value.map((m): [string, BatchState<E[]>] => {
        const request = requestOf.get(m.id);
        // What it showed stays until its new answer comes, as when the
        // range moves
        const data =
          (queryOf(memberKey(m))?.state.data as E[] | undefined) ??
          previous?.get(m.key)?.data;
        const error = request?.error ?? null;
        return [
          m.key,
          {
            isPending: data === undefined && error == null,
            isFetching: request?.retry.isFetching ?? false,
            error,
            data,
            retry: error == null ? undefined : request?.retry,
          },
        ];
      })
    );
  });
};

const seriesOf = ({ stype, tname, mperiod, leaf }: SeriesRef) =>
  leaf == null ? { stype, tname, mperiod } : { stype, tname, mperiod, leaf };

interface HistoryGroup {
  scope: SeriesScope;
  series: SeriesOfStations;
}

const historyMember = (s: StationSeries): Member<HistoryGroup> => {
  const group = { scope: s.scope, series: seriesOf(s.ref) };
  const groupId = JSON.stringify(group);
  return {
    id: memberId(groupId, s.ref.scode),
    groupId,
    group,
    code: s.ref.scode,
  };
};

const historyUrlOf: UrlOf<HistoryGroup, TimeRange> = (
  { scope, series },
  codes,
  range
) => historyBatchUrl(scope, series, codes, range);

/** The history requests of these series over a range; exported to be tested. */
export const planHistoryBatches = (
  series: readonly StationSeries[],
  range: TimeRange
): Batch<HistoryGroup>[] =>
  planBatches(series.map(historyMember), (group, codes) =>
    historyUrlOf(group, codes, range)
  );

/**
 * The history of many series over one range, one request per series of up
 * to 25 stations, run a few at a time; a range of a signed-in person longer
 * than one request may span is asked in windows, one after the other. Each
 * series reads its station's part.
 */
export const useBatchedHistories = (
  series: MaybeRef<readonly StationSeries[]>,
  range: MaybeRef<TimeRange>,
  limit: Limiter
) =>
  useBatched<HistoryGroup, TimeRange, StationSeries, HistoryPoint>({
    name: 'history',
    items: series,
    context: range,
    groupOf: (s) => historyMember(s).group,
    codeOf: (s) => s.ref.scode,
    urlOf: historyUrlOf,
    fetch: ({ scope, series: of }, codes, t, signal) =>
      fetchHistoryBatch(scope, of, codes, t, signal),
    staleTime: historyStaleTime,
    limit,
  });

/**
 * The latest values of the series of many stations, one request per scope
 * of up to 25 stations, run a few at a time.
 */
export const useBatchedLatest = (
  stations: MaybeRef<readonly ScopedStation[]>,
  limit: Limiter
) =>
  useBatched<SeriesScope, null, ScopedStation, SeriesSummary>({
    name: 'latest',
    items: stations,
    context: null,
    groupOf: (s) => s.scope,
    codeOf: (s) => s.scode,
    urlOf: (scope, codes) => stationsLatestUrl(scope, codes),
    fetch: (scope, codes, _, signal) =>
      fetchStationsLatest(scope, codes, signal),
    staleTime: latestStaleTime,
    limit,
  });
