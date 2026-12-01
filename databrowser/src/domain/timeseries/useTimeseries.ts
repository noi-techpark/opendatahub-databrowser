// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { keepPreviousData, useQueries, useQuery } from '@tanstack/vue-query';
import { MaybeRef, computed, toValue } from 'vue';
import { TimeRange } from './ranges';
import { loadSparkline } from './sparklineBatch';
import { SeriesRef, seriesKey } from './seriesKey';
import { SeriesScope } from './seriesScope';
import {
  fetchDataTypes,
  fetchHistory,
  fetchHistoryPage,
  fetchLatest,
  fetchStationLatest,
  LatestQuery,
} from './timeseriesApi';
import { isRetriable } from './timeseriesErrors';

// Latest values change every few minutes at best
export const latestStaleTime = 60 * 1000;
// A range that ends in the past never changes, one that ends now barely does
export const historyStaleTime = 5 * 60 * 1000;

export const latestQueryKey = (query: LatestQuery) => [
  'timeseries',
  'latest',
  query.scope,
  query.filters ?? {},
  query.where ?? null,
  query.offset ?? 0,
  query.limit ?? null,
  query.select ?? null,
];

const stationLatestQueryKey = (scope: SeriesScope, scode: string) => [
  'timeseries',
  'station-latest',
  scope,
  scode,
];

export const historyQueryKey = (
  scope: SeriesScope,
  ref: SeriesRef,
  range: TimeRange
) => ['timeseries', 'history', scope, seriesKey(ref), range.from, range.to];

/** One series within the scope of the distribution that holds it. */
export interface ScopedSeries {
  scope: SeriesScope;
  ref: SeriesRef;
}

// A refusal says the same the second time
export const retryTimeseries = (failureCount: number, error: unknown) =>
  failureCount < 1 && isRetriable(error);

export const useLatestRows = (query: MaybeRef<LatestQuery | undefined>) =>
  useQuery({
    queryKey: computed(() => {
      const q = toValue(query);
      return q == null
        ? ['timeseries', 'latest', 'no-query']
        : latestQueryKey(q);
    }),
    queryFn: ({ signal }) => fetchLatest(toValue(query) as LatestQuery, signal),
    enabled: computed(() => toValue(query) != null),
    placeholderData: keepPreviousData,
    staleTime: latestStaleTime,
    retry: retryTimeseries,
  });

export const useStationLatest = (
  scope: MaybeRef<SeriesScope | undefined>,
  scode: MaybeRef<string | undefined>
) =>
  useQuery({
    queryKey: computed(() => [
      'timeseries',
      'station-latest',
      toValue(scope) ?? null,
      toValue(scode) ?? '',
    ]),
    queryFn: ({ signal }) =>
      fetchStationLatest(
        toValue(scope) as SeriesScope,
        toValue(scode) as string,
        signal
      ),
    enabled: computed(() => toValue(scope) != null && !!toValue(scode)),
    staleTime: latestStaleTime,
    retry: retryTimeseries,
  });

// The latest values of several stations, one request per station
export const useStationsLatest = (
  stations: MaybeRef<readonly { scope: SeriesScope; scode: string }[]>
) =>
  useQueries({
    queries: computed(() =>
      toValue(stations).map(({ scope, scode }) => ({
        queryKey: stationLatestQueryKey(scope, scode),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          fetchStationLatest(scope, scode, signal),
        staleTime: latestStaleTime,
        retry: retryTimeseries,
      }))
    ),
  });

// The history of several series over one range, one request per series
export const useSeriesHistories = (
  series: MaybeRef<readonly ScopedSeries[]>,
  range: MaybeRef<TimeRange | undefined>
) =>
  useQueries({
    queries: computed(() => {
      const t = toValue(range);
      return toValue(series).map(({ scope, ref }) => ({
        queryKey:
          t == null
            ? ['timeseries', 'history', scope, seriesKey(ref), 'no-range']
            : historyQueryKey(scope, ref, t),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          fetchHistory(scope, ref, t as TimeRange, signal),
        enabled: t != null,
        staleTime: historyStaleTime,
        retry: retryTimeseries,
      }));
    }),
  });

// The response of the history request as the API sends it
export const useHistoryPage = (
  scope: MaybeRef<SeriesScope | undefined>,
  ref: MaybeRef<SeriesRef | undefined>,
  range: MaybeRef<TimeRange | undefined>
) =>
  useQuery({
    queryKey: computed(() => {
      const r = toValue(ref);
      const t = toValue(range);
      return [
        'timeseries',
        'history-page',
        toValue(scope) ?? null,
        r && seriesKey(r),
        t?.from,
        t?.to,
      ];
    }),
    queryFn: ({ signal }) =>
      fetchHistoryPage(
        toValue(scope) as SeriesScope,
        toValue(ref) as SeriesRef,
        toValue(range) as TimeRange,
        signal
      ),
    enabled: computed(
      () =>
        toValue(scope) != null && toValue(ref) != null && toValue(range) != null
    ),
    staleTime: historyStaleTime,
    retry: retryTimeseries,
  });

const sparklineStaleTime = 5 * 60 * 1000;

export interface SparklineQuery {
  scope: SeriesScope;
  scode: string;
  tname: string;
  range: TimeRange;
}

// Loaded once enabled, which a table cell is when it comes on screen, and
// once its query is known
export const useSparkline = (
  query: MaybeRef<SparklineQuery | undefined>,
  enabled: MaybeRef<boolean>
) =>
  useQuery({
    queryKey: computed(() => {
      const q = toValue(query);
      return [
        'timeseries',
        'sparkline',
        q?.scope ?? null,
        q?.scode,
        q?.tname,
        q?.range.from,
      ];
    }),
    queryFn: ({ signal }) => {
      const q = toValue(query) as SparklineQuery;
      return loadSparkline(q.scope, q.scode, q.tname, q.range, signal);
    },
    enabled: computed(() => toValue(enabled) && toValue(query) != null),
    staleTime: sparklineStaleTime,
    retry: retryTimeseries,
  });

// Data types change with a new station, not with a new value
export const useDataTypes = (scope: MaybeRef<SeriesScope | undefined>) =>
  useQuery({
    queryKey: computed(() => ['timeseries', 'data-types', toValue(scope)]),
    queryFn: ({ signal }) =>
      fetchDataTypes(toValue(scope) as SeriesScope, signal),
    enabled: computed(() => toValue(scope) != null),
    staleTime: 60 * 60 * 1000,
    retry: retryTimeseries,
  });
