// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { MaybeRef, computed, toValue } from 'vue';
import { TimeRange } from './ranges';
import { SeriesRef, seriesKey } from './seriesKey';
import {
  fetchHistory,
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
      return q == null ? ['timeseries', 'latest'] : latestQueryKey(q);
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
        ? ['timeseries', 'history']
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
