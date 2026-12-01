// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/vue-query';
import { computed, toValue, watchEffect, type MaybeRef, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDistributionSummaries } from '../../../catalog/useCatalog';
import {
  fetchDataTypePairs,
  fetchLatest,
  fetchStations,
  type LatestQuery,
  type StationQuery,
} from '../../timeseriesApi';
import { latestStaleTime, retryTimeseries } from '../../useTimeseries';
import type { StationTarget } from './addSeriesUrlState';
import { stationSeriesQuery } from './browseQuery';
import { dataTypeEntriesOf } from './dataTypes';
import { seriesSourcesOf } from './seriesSources';

/** The catalog's series distributions, loaded once per session. */
export const useSeriesSources = () => {
  const { locale } = useI18n();
  const { data, error, isPending, refetch } = useDistributionSummaries();
  return {
    sources: computed(() => seriesSourcesOf(data.value ?? [], locale.value)),
    error,
    isPending,
    refetch,
  };
};

interface Page<T> {
  rows: T[];
  hasMore: boolean;
}

// Pages of one query read one after the other on request; the rows of every
// page read so far, and whether the last was full. Pages read are never read
// again on their own: a refetch would repeat every page, up to a megabyte each
const usePagedQuery = <Q extends { limit?: number }, T>(
  name: string,
  query: MaybeRef<Q | undefined>,
  fetchPage: (
    query: Q & { offset: number },
    signal: AbortSignal
  ) => Promise<Page<T>>
) => {
  const result = useInfiniteQuery({
    queryKey: computed((): unknown[] => [
      'timeseries',
      'add-series',
      name,
      toValue(query) ?? null,
    ]),
    queryFn: ({ pageParam, signal }): Promise<Page<T>> =>
      fetchPage({ ...(toValue(query) as Q), offset: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (last: Page<T>, pages: Page<T>[]) =>
      last.hasMore ? pages.length * (toValue(query)?.limit ?? 0) : undefined,
    enabled: computed(() => toValue(query) != null),
    placeholderData: keepPreviousData,
    staleTime: latestStaleTime,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: retryTimeseries,
  });
  return {
    rows: computed(() => result.data.value?.pages.flatMap((p) => p.rows) ?? []),
    pageCount: computed(() => result.data.value?.pages.length ?? 0),
    hasMore: computed(() => result.hasNextPage.value),
    loadMore: () => result.fetchNextPage(),
    isFetching: result.isFetching,
    isPending: computed(() => toValue(query) != null && result.isPending.value),
    // The rows are those of the query before, shown while the new one loads
    isPlaceholder: result.isPlaceholderData,
    error: result.error,
    refetch: () => result.refetch(),
  };
};

export type PagedQuery = ReturnType<typeof usePagedQuery>;

/**
 * Reads the next page by itself while `wanted` holds, up to `maxPages` read
 * in all, for an order or a filter the API cannot apply, such as freshness:
 * without it a list opens on empty or stale pages, each behind a click. Says
 * whether it is still reading.
 */
export const useFillPages = (
  paged: PagedQuery,
  wanted: Ref<boolean>,
  maxPages: number
) => {
  const filling = computed(
    () =>
      wanted.value &&
      paged.hasMore.value &&
      paged.pageCount.value < maxPages &&
      !paged.isPlaceholder.value &&
      paged.error.value == null
  );
  watchEffect(() => {
    if (filling.value && !paged.isFetching.value) void paged.loadMore();
  });
  return filling;
};

/** Stations by name or code across station types, page by page. */
export const useStationSearch = (
  query: MaybeRef<Omit<StationQuery, 'offset'> | undefined>
) => usePagedQuery('stations', query, (q, signal) => fetchStations(q, signal));

/** The stations of one data type, page by page. */
export const useDataTypeStations = (
  query: MaybeRef<Omit<LatestQuery, 'offset'> | undefined>
) =>
  usePagedQuery('data-type-stations', query, (q, signal) =>
    fetchLatest(q, signal)
  );

/** Every series of one station. */
export const useStationSeries = (
  station: MaybeRef<StationTarget | undefined>
) =>
  useQuery({
    queryKey: computed(() => [
      'timeseries',
      'add-series',
      'station',
      toValue(station) ?? null,
    ]),
    queryFn: async ({ signal }) =>
      (
        await fetchLatest(
          stationSeriesQuery(toValue(station) as StationTarget),
          signal
        )
      ).rows,
    enabled: computed(() => toValue(station) != null),
    staleTime: latestStaleTime,
    retry: retryTimeseries,
  });

/** The data types of every station type, loaded once per session. */
export const useDataTypeEntries = () => {
  const result = useQuery({
    queryKey: ['timeseries', 'add-series', 'data-types'],
    queryFn: ({ signal }) => fetchDataTypePairs(signal),
    staleTime: Infinity,
    retry: retryTimeseries,
  });
  return {
    entries: computed(() => dataTypeEntriesOf(result.data.value ?? [])),
    isPending: result.isPending,
    error: result.error,
    refetch: () => result.refetch(),
  };
};
