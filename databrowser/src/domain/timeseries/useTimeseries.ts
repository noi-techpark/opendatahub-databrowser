// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { keepPreviousData, useQueries, useQuery } from '@tanstack/vue-query';
import { MaybeRef, computed, toValue } from 'vue';
import { TimeRange } from './ranges';
import { loadSparkline } from './sparklineBatch';
import { SeriesRef, seriesKey } from './seriesKey';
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
  query.stype,
  query.filters ?? {},
  query.where ?? null,
  query.offset ?? 0,
  query.limit ?? null,
];

const stationLatestQueryKey = (stype: string, scode: string) => [
  'timeseries',
  'station-latest',
  stype,
  scode,
];

export const historyQueryKey = (ref: SeriesRef, range: TimeRange) => [
  'timeseries',
  'history',
  seriesKey(ref),
  range.from,
  range.to,
];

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
  stype: MaybeRef<string | undefined>,
  scode: MaybeRef<string | undefined>
) =>
  useQuery({
    queryKey: computed(() =>
      stationLatestQueryKey(toValue(stype) ?? '', toValue(scode) ?? '')
    ),
    queryFn: ({ signal }) =>
      fetchStationLatest(
        toValue(stype) as string,
        toValue(scode) as string,
        signal
      ),
    enabled: computed(() => !!toValue(stype) && !!toValue(scode)),
    staleTime: latestStaleTime,
    retry: retryTimeseries,
  });

// The range is the caller's to keep stable: a "now" that moves with every
// render would ask again every time
export const useSeriesHistory = (
  ref: MaybeRef<SeriesRef | undefined>,
  range: MaybeRef<TimeRange | undefined>
) =>
  useQuery({
    queryKey: computed(() => {
      const r = toValue(ref);
      const t = toValue(range);
      return r == null || t == null
        ? ['timeseries', 'history', r && seriesKey(r), t?.from, t?.to]
        : historyQueryKey(r, t);
    }),
    queryFn: ({ signal }) =>
      fetchHistory(
        toValue(ref) as SeriesRef,
        toValue(range) as TimeRange,
        signal
      ),
    enabled: computed(() => toValue(ref) != null && toValue(range) != null),
    staleTime: historyStaleTime,
    retry: retryTimeseries,
  });

// The latest values of several stations, one request per station
export const useStationsLatest = (
  stations: MaybeRef<readonly { stype: string; scode: string }[]>
) =>
  useQueries({
    queries: computed(() =>
      toValue(stations).map(({ stype, scode }) => ({
        queryKey: stationLatestQueryKey(stype, scode),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          fetchStationLatest(stype, scode, signal),
        staleTime: latestStaleTime,
        retry: retryTimeseries,
      }))
    ),
  });

// The history of several series over one range, one request per series
export const useSeriesHistories = (
  refs: MaybeRef<readonly SeriesRef[]>,
  range: MaybeRef<TimeRange | undefined>
) =>
  useQueries({
    queries: computed(() => {
      const t = toValue(range);
      return toValue(refs).map((ref) => ({
        queryKey:
          t == null
            ? ['timeseries', 'history', seriesKey(ref), 'no-range']
            : historyQueryKey(ref, t),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          fetchHistory(ref, t as TimeRange, signal),
        enabled: t != null,
        staleTime: historyStaleTime,
        retry: retryTimeseries,
      }));
    }),
  });

// The response of the history request as the API sends it
export const useHistoryPage = (
  ref: MaybeRef<SeriesRef | undefined>,
  range: MaybeRef<TimeRange | undefined>
) =>
  useQuery({
    queryKey: computed(() => {
      const r = toValue(ref);
      const t = toValue(range);
      return ['timeseries', 'history-page', r && seriesKey(r), t?.from, t?.to];
    }),
    queryFn: ({ signal }) =>
      fetchHistoryPage(
        toValue(ref) as SeriesRef,
        toValue(range) as TimeRange,
        signal
      ),
    enabled: computed(() => toValue(ref) != null && toValue(range) != null),
    staleTime: historyStaleTime,
    retry: retryTimeseries,
  });

const sparklineStaleTime = 5 * 60 * 1000;

// Loaded once enabled, which a table cell is when it comes on screen
export const useSparkline = (
  query: MaybeRef<{
    stype: string;
    scode: string;
    tname: string;
    range: TimeRange;
  }>,
  enabled: MaybeRef<boolean>
) =>
  useQuery({
    queryKey: computed(() => {
      const q = toValue(query);
      return [
        'timeseries',
        'sparkline',
        q.stype,
        q.scode,
        q.tname,
        q.range.from,
      ];
    }),
    queryFn: ({ signal }) => {
      const q = toValue(query);
      return loadSparkline(q.stype, q.scode, q.tname, q.range, signal);
    },
    enabled: computed(() => toValue(enabled)),
    staleTime: sparklineStaleTime,
    retry: retryTimeseries,
  });

// Data types change with a new station, not with a new value
export const useDataTypes = (stype: MaybeRef<string | undefined>) =>
  useQuery({
    queryKey: computed(() => ['timeseries', 'data-types', toValue(stype)]),
    queryFn: ({ signal }) => fetchDataTypes(toValue(stype) as string, signal),
    enabled: computed(() => !!toValue(stype)),
    staleTime: 60 * 60 * 1000,
    retry: retryTimeseries,
  });
