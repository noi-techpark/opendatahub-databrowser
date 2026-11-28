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
import { findSeriesDistribution } from '../seriesDistributions';
import { baseRef, SeriesRef, seriesKey } from '../seriesKey';
import { SeriesScope } from '../seriesScope';
import { useSeriesHistories, useStationsLatest } from '../useTimeseries';
import { useSeriesDistributions } from './useSeriesDistributions';

interface Entry extends ChartEntry {
  key: string;
}

// An entry within the scope of the distribution that holds it
export interface ScopedEntry extends Entry {
  distribution: string;
  scope: SeriesScope;
}

const stationKey = (ref: SeriesRef) => `${ref.stype}~${ref.scode}`;

const stationOf = (e: ScopedEntry) => `${e.distribution}~${e.ref.scode}`;

const unique = <T>(items: readonly T[], keyOf: (item: T) => string) => [
  ...new Map(items.map((item) => [keyOf(item), item])).values(),
];

/** The entries of the chart keys, each with the distribution that holds it once that is known. */
const useScopedEntries = (keys: Ref<string[]>) => {
  const entries = computed<Entry[]>(() =>
    keys.value.flatMap((key) => {
      const entry = parseChartKey(key);
      return entry == null ? [] : [{ key, ...entry }];
    })
  );

  const distributions = useSeriesDistributions();
  // A link made before series named their distribution: the distribution
  // that holds each of its stations is asked once
  const unnamed = computed(() =>
    unique(
      entries.value.filter((e) => e.distribution == null).map((e) => e.ref),
      stationKey
    )
  );
  const found = useQueries({
    queries: computed(() =>
      unnamed.value.map(({ stype, scode }) => ({
        queryKey: ['timeseries', 'series-distribution', stype, scode],
        queryFn: async ({ signal }: { signal: AbortSignal }) =>
          (
            await findSeriesDistribution(
              distributions.value,
              { stype, scode },
              signal
            )
          )?.id ?? null,
        enabled: distributions.value.length > 0,
        staleTime: Infinity,
      }))
    ),
  });
  const foundOf = computed(
    () =>
      new Map(unnamed.value.map((ref, i) => [stationKey(ref), found.value[i]]))
  );
  const distributionOf = (entry: Entry) =>
    entry.distribution ??
    foundOf.value.get(stationKey(entry.ref))?.data ??
    undefined;

  const scoped = computed<ScopedEntry[]>(() =>
    entries.value.flatMap((entry) => {
      const distribution = distributionOf(entry);
      const scope = distributions.value.find(
        (d) => d.id === distribution
      )?.scope;
      return distribution == null || scope == null
        ? []
        : [{ ...entry, distribution, scope }];
    })
  );

  // No distribution of the catalog holds it, as far as the catalog is read
  const homeless = computed(() => {
    if (distributions.value.length === 0) return new Set<string>();
    const placed = new Set(scoped.value.map((e) => e.key));
    return new Set(
      entries.value
        .filter(
          (e) =>
            !placed.has(e.key) &&
            (e.distribution != null ||
              foundOf.value.get(stationKey(e.ref))?.isSuccess === true)
        )
        .map((e) => e.key)
    );
  });

  return { entries, scoped, homeless };
};

/**
 * The series of the charts page: the distribution that holds each, the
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
  const latest = useStationsLatest(stations);
  // A series is drawn once its latest value says it is not JSON, or once
  // its station could not be read
  const settled = computed(
    () =>
      new Set(
        stations.value
          .filter((_, i) => latest.value[i]?.isPending === false)
          .map(({ key }) => key)
      )
  );
  const summaries = computed(() => {
    const byStation = new Map<string, Map<string, SeriesSummary>>();
    stations.value.forEach(({ key }, i) => {
      byStation.set(
        key,
        new Map((latest.value[i]?.data ?? []).map((s) => [s.key, s]))
      );
    });
    return byStation;
  });
  const infos = computed(
    () =>
      new Map(
        entries.value.map((entry) => {
          const scope = scoped.value.find((e) => e.key === entry.key);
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
  const histories = useSeriesHistories(drawn, range);
  const historyOf = computed(
    () => new Map(drawn.value.map((e, i) => [e.key, histories.value[i]]))
  );

  return {
    keys,
    infos,
    homeless,
    historyOf,
    distributionOf: (key: string) =>
      scoped.value.find((e) => e.key === key)?.distribution,
  };
};

export type ChartsSeries = ReturnType<typeof useChartsSeries>;
