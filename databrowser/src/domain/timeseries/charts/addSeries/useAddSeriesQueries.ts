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
import { seriesKey } from '../../seriesKey';
import { stationTargetKey, type StationTarget } from './addSeriesUrlState';
import { holdsJson, stationSeriesQuery, valueKindQuery } from './browseQuery';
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

// Pages left behind by a drill-in stay this long, so a long stay in a
// station still comes back to the list where it was, without reading it again
const PAGES_KEPT_MS = 30 * 60 * 1000;

interface Page<T> {
  rows: T[];
  hasMore: boolean;
}

// Pages of one query read one after the other on request: the rows of every
// page read so far, and whether the last was full. The API pages without a
// stable order, so two pages may share rows and miss others: a row read
// twice is kept where it first came. Pages read are kept until the query is
// asked again explicitly, since any refresh, on a timer, focus, mount or
// reconnect, would read every page again, up to several hundred KB each
const usePagedQuery = <Q extends { limit?: number }, T>(
  name: string,
  query: MaybeRef<Q | undefined>,
  fetchPage: (
    query: Q & { offset: number },
    signal: AbortSignal
  ) => Promise<Page<T>>,
  keyOf: (row: T) => string
) => {
  const key = computed(() => JSON.stringify(toValue(query) ?? null));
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
      last.hasMore
        ? pages.reduce((sum, page) => sum + page.rows.length, 0)
        : undefined,
    enabled: computed(() => toValue(query) != null),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: PAGES_KEPT_MS,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    retry: retryTimeseries,
  });
  const rows = computed(() => {
    const unique = new Map<string, T>();
    for (const page of result.data.value?.pages ?? []) {
      for (const row of page.rows) {
        const id = keyOf(row);
        if (!unique.has(id)) unique.set(id, row);
      }
    }
    return [...unique.values()];
  });
  return {
    key,
    rows,
    pageCount: computed(() => result.data.value?.pages.length ?? 0),
    hasMore: computed(() => result.hasNextPage.value),
    // A second call while a page is read waits for it rather than asking it
    // again
    loadMore: () => result.fetchNextPage({ cancelRefetch: false }),
    isFetching: result.isFetching,
    isPending: computed(() => toValue(query) != null && result.isPending.value),
    // The rows are those of the query before, shown while the new one loads
    isPlaceholder: result.isPlaceholderData,
    error: result.error,
    // A later page failed: the pages before it stay
    isLoadMoreError: result.isFetchNextPageError,
    refetch: () => result.refetch(),
  };
};

export type PagedQuery = ReturnType<typeof usePagedQuery>;

/**
 * Reads the next page by itself while `wanted` holds, up to `maxPages` read
 * in all, for an order or a filter the API cannot apply, such as freshness:
 * without it a list opens on empty or stale pages, each behind a click. Once
 * `wanted` has failed for a query it stays failed for it, so a list in view
 * never starts reading by itself, as when a series ages past a day. Says
 * whether it is still reading.
 */
export const useFillPages = (
  paged: PagedQuery,
  wanted: Ref<boolean>,
  maxPages: number
) => {
  const settled = new Set<string>();
  const ready = computed(
    () =>
      paged.pageCount.value > 0 &&
      !paged.isPlaceholder.value &&
      paged.error.value == null
  );
  const filling = computed(
    () =>
      ready.value &&
      !settled.has(paged.key.value) &&
      wanted.value &&
      paged.hasMore.value &&
      paged.pageCount.value < maxPages
  );
  watchEffect(() => {
    if (ready.value && !filling.value) settled.add(paged.key.value);
  });
  watchEffect(() => {
    if (filling.value && !paged.isFetching.value) void paged.loadMore();
  });
  return filling;
};

/** Stations by name or code across station types, page by page. */
export const useStationSearch = (
  query: MaybeRef<Omit<StationQuery, 'offset'> | undefined>
) =>
  usePagedQuery(
    'stations',
    query,
    (q, signal) => fetchStations(q, signal),
    stationTargetKey
  );

/** The series of one data type, page by page. */
export const useDataTypeStations = (
  query: MaybeRef<Omit<LatestQuery, 'offset'> | undefined>
) =>
  usePagedQuery(
    'data-type-stations',
    query,
    (q, signal) => fetchLatest(q, signal),
    (summary) => seriesKey(summary.ref)
  );

/**
 * Whether the values of a data type are JSON, read once per data type. It is
 * a query of its own: the API orders its rows differently for another
 * select, so a row read here and pages read without the value would not add
 * up. Undefined until read.
 */
export const useValueKind = (tname: MaybeRef<string>) => {
  const result = useQuery({
    queryKey: computed(() => [
      'timeseries',
      'add-series',
      'value-kind',
      toValue(tname),
    ]),
    queryFn: async ({ signal }) =>
      holdsJson(
        (await fetchLatest(valueKindQuery(toValue(tname)), signal)).rows
      ),
    staleTime: Infinity,
    retry: retryTimeseries,
  });
  return {
    holdsJson: result.data,
    isPending: result.isPending,
    error: result.error,
    refetch: () => result.refetch(),
  };
};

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
