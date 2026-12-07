// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQueries } from '@tanstack/vue-query';
import { computed, type Ref } from 'vue';
import { ChartEntry, parseChartKey } from '../chartKey';
import { ChartsState } from '../chartsUrlState';
import { TimeRange } from '../ranges';
import { SeriesSummary } from '../rows';
import { seriesInfo } from '../seriesInfo';
import { findSeriesCatalogDataset } from '../seriesCatalogDatasets';
import { baseRef, SeriesRef, seriesKey } from '../seriesKey';
import { SeriesScope } from '../seriesScope';
import { createLimiter } from '../requestBatches';
import { useBatchedHistories, useBatchedLatest } from './useBatchedSeries';
import { useSeriesCatalogDatasets } from './useSeriesCatalogDatasets';

// Requests of the charts page in flight at once
const CONCURRENT_REQUESTS = 4;

interface Entry extends ChartEntry {
  key: string;
}

// An entry within the scope of the dataset that holds it
export interface ScopedEntry extends Entry {
  catalogDataset: string;
  scope: SeriesScope;
}

const stationKey = (ref: SeriesRef) => `${ref.stype}~${ref.scode}`;

const stationOf = (e: ScopedEntry) => `${e.catalogDataset}~${e.ref.scode}`;

const unique = <T>(items: readonly T[], keyOf: (item: T) => string) => [
  ...new Map(items.map((item) => [keyOf(item), item])).values(),
];

/** The entries of the chart keys, each with the dataset that holds it once that is known. */
const useScopedEntries = (keys: Ref<string[]>) => {
  const entries = computed<Entry[]>(() =>
    keys.value.flatMap((key) => {
      const entry = parseChartKey(key);
      return entry == null ? [] : [{ key, ...entry }];
    })
  );

  const catalogDatasets = useSeriesCatalogDatasets();
  // A link made before series named their dataset: the dataset
  // that holds each of its stations is asked once
  const unnamed = computed(() =>
    unique(
      entries.value.filter((e) => e.catalogDataset == null).map((e) => e.ref),
      stationKey
    )
  );
  const found = useQueries({
    queries: computed(() =>
      unnamed.value.map(({ stype, scode }) => ({
        queryKey: ['timeseries', 'series-catalog-dataset', stype, scode],
        queryFn: async ({ signal }: { signal: AbortSignal }) =>
          (
            await findSeriesCatalogDataset(
              catalogDatasets.value,
              { stype, scode },
              signal
            )
          )?.id ?? null,
        enabled: catalogDatasets.value.length > 0,
        staleTime: Infinity,
      }))
    ),
  });
  const foundOf = computed(
    () =>
      new Map(unnamed.value.map((ref, i) => [stationKey(ref), found.value[i]]))
  );
  const catalogDatasetOf = (entry: Entry) =>
    entry.catalogDataset ??
    foundOf.value.get(stationKey(entry.ref))?.data ??
    undefined;

  const scopeOf = computed(
    () => new Map(catalogDatasets.value.map((d) => [d.id, d.scope]))
  );
  const scoped = computed<ScopedEntry[]>(() =>
    entries.value.flatMap((entry) => {
      const catalogDataset = catalogDatasetOf(entry);
      const scope =
        catalogDataset == null ? undefined : scopeOf.value.get(catalogDataset);
      return catalogDataset == null || scope == null
        ? []
        : [{ ...entry, catalogDataset, scope }];
    })
  );

  // No dataset of the catalog holds it, as far as the catalog is read
  const homeless = computed(() => {
    if (catalogDatasets.value.length === 0) return new Set<string>();
    const placed = new Set(scoped.value.map((e) => e.key));
    return new Set(
      entries.value
        .filter(
          (e) =>
            !placed.has(e.key) &&
            (e.catalogDataset != null ||
              foundOf.value.get(stationKey(e.ref))?.isSuccess === true)
        )
        .map((e) => e.key)
    );
  });

  return { entries, scoped, homeless };
};

/**
 * The series of the charts page: the dataset that holds each, the
 * latest values of their stations, which describe them, and the history of
 * every series drawn in the range.
 */
export const useChartsSeries = (
  state: Ref<ChartsState>,
  range: Ref<TimeRange>
) => {
  const keys = computed(() => state.value.panels.flatMap((p) => p.keys));
  const { entries, scoped, homeless } = useScopedEntries(keys);

  const stations = computed(() =>
    unique(scoped.value, stationOf).map((e) => ({
      key: stationOf(e),
      scope: e.scope,
      scode: e.ref.scode,
    }))
  );
  // One limit for every request of the page, so its history and its latest
  // values together never ask more than a few at once
  const limit = createLimiter(CONCURRENT_REQUESTS);
  const latest = useBatchedLatest(stations, limit);
  // A series is drawn once its latest value says it is not JSON, or once
  // its station could not be read
  const settled = computed(
    () =>
      new Set(
        stations.value
          .filter(({ key }) => latest.value.get(key)?.isPending === false)
          .map(({ key }) => key)
      )
  );
  const summaries = computed(() => {
    const byStation = new Map<string, Map<string, SeriesSummary>>();
    for (const { key } of stations.value) {
      byStation.set(
        key,
        new Map((latest.value.get(key)?.data ?? []).map((s) => [s.key, s]))
      );
    }
    return byStation;
  });
  const scopedOf = computed(() => new Map(scoped.value.map((e) => [e.key, e])));
  const infos = computed(
    () =>
      new Map(
        entries.value.map((entry) => {
          const scope = scopedOf.value.get(entry.key);
          const summary =
            scope == null
              ? undefined
              : summaries.value
                  .get(stationOf(scope))
                  ?.get(seriesKey(baseRef(entry.ref)));
          return [entry.key, seriesInfo(entry.ref, summary)];
        })
      )
  );

  const drawn = computed(() =>
    scoped.value.filter(
      (e) =>
        settled.value.has(stationOf(e)) &&
        infos.value.get(e.key)?.kind !== 'json'
    )
  );
  const historyOf = useBatchedHistories(drawn, range, limit);

  return {
    keys,
    styleOf: computed(() => new Map(keys.value.map((key, i) => [key, i]))),
    infos,
    homeless,
    historyOf,
    catalogDatasetOf: (key: string) => scopedOf.value.get(key)?.catalogDataset,
  };
};

export type ChartsSeries = ReturnType<typeof useChartsSeries>;
