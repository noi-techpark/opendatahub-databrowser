// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { loadCatalogDatasetSummaries } from '../catalog/catalogApi';
import { chartsOf } from '../catalog/catalogDatasetCharts';
import type { Capabilities } from '../catalog/viewerContract';
import { CatalogDatasetSummary } from '../catalog/types';
import { SeriesScope, seriesScopeOf } from './seriesScope';
import { fetchHasStation, fetchLatest } from './timeseriesApi';
import { isQuotaError, isRetriable } from './timeseriesErrors';

/**
 * A dataset of a station type whose records are series or stations,
 * with the scope that holds them.
 */
export interface ScopedCatalogDataset {
  id: string;
  title: CatalogDatasetSummary['title'];
  collectionId: string;
  scope: SeriesScope;
}

export interface Station {
  stype: string;
  scode: string;
  collectionId?: string;
}

const scopedCatalogDatasetsOf = (
  summaries: readonly CatalogDatasetSummary[],
  records: Exclude<Capabilities['charts'], 'none'>
): ScopedCatalogDataset[] =>
  summaries
    .filter((summary) => chartsOf(summary) === records)
    .flatMap((summary) => {
      const scope = seriesScopeOf(summary);
      return scope == null
        ? []
        : [
            {
              id: summary.id,
              title: summary.title,
              collectionId: summary.collectionId,
              scope,
            },
          ];
    });

export const seriesCatalogDatasetsOf = (
  summaries: readonly CatalogDatasetSummary[]
): ScopedCatalogDataset[] => scopedCatalogDatasetsOf(summaries, 'series');

export const stationCatalogDatasetsOf = (
  summaries: readonly CatalogDatasetSummary[]
): ScopedCatalogDataset[] => scopedCatalogDatasetsOf(summaries, 'stations');

type Holds = (
  scope: SeriesScope,
  scode: string,
  signal?: AbortSignal
) => Promise<boolean>;

interface Lookup {
  holder?: ScopedCatalogDataset;
  failures: unknown[];
}

// Each candidate of the station type (of the collection, when known) is asked
// for the station within its own scope, one row; the one that answers with a
// row holds it. A candidate that cannot be read (a closed origin, an outage)
// does not hide one that does
const findHolder = async (
  catalogDatasets: readonly ScopedCatalogDataset[],
  station: Station,
  holds: Holds,
  signal?: AbortSignal
): Promise<Lookup> => {
  const candidates = catalogDatasets.filter(
    ({ scope, collectionId }) =>
      scope.stype === station.stype &&
      (station.collectionId == null || collectionId === station.collectionId)
  );
  const answers = await Promise.allSettled(
    candidates.map(({ scope }) => holds(scope, station.scode, signal))
  );
  return {
    holder: candidates.find(
      (_, i) => answers[i].status === 'fulfilled' && answers[i].value
    ),
    failures: answers.flatMap((answer) =>
      answer.status === 'rejected' ? [answer.reason] : []
    ),
  };
};

const holdsSeries: Holds = async (scope, scode, signal) =>
  (
    await fetchLatest(
      { scope, filters: { stations: [scode] }, limit: 1 },
      signal
    )
  ).rows.length > 0;

/**
 * The series dataset that holds a station, for a series named without
 * its dataset: the one with a latest value of the station.
 */
export const findSeriesCatalogDataset = async (
  catalogDatasets: readonly ScopedCatalogDataset[],
  station: Station,
  signal?: AbortSignal
): Promise<ScopedCatalogDataset | undefined> =>
  (await findHolder(catalogDatasets, station, holdsSeries, signal)).holder;

/**
 * The station dataset whose inventory lists a station, where a series
 * page leads to its station. When none lists it but one could not answer for
 * a reason that may pass (an outage, the quota), the lookup fails rather than
 * report a station no inventory lists.
 */
export const findStationCatalogDataset = async (
  catalogDatasets: readonly ScopedCatalogDataset[],
  station: Station,
  signal?: AbortSignal
): Promise<ScopedCatalogDataset | undefined> => {
  const { holder, failures } = await findHolder(
    catalogDatasets,
    station,
    fetchHasStation,
    signal
  );
  const passing = failures.find((err) => isRetriable(err) || isQuotaError(err));
  if (holder == null && passing != null) throw passing;
  return holder;
};

/** findSeriesCatalogDataset over the catalog's datasets, loaded once. */
export const loadSeriesCatalogDataset = async (
  station: Station
): Promise<ScopedCatalogDataset | undefined> =>
  findSeriesCatalogDataset(
    seriesCatalogDatasetsOf(await loadCatalogDatasetSummaries()),
    station
  );

/** findStationCatalogDataset over the catalog's datasets, loaded once. */
export const loadStationCatalogDataset = async (
  station: Station,
  signal?: AbortSignal
): Promise<ScopedCatalogDataset | undefined> =>
  findStationCatalogDataset(
    stationCatalogDatasetsOf(await loadCatalogDatasetSummaries()),
    station,
    signal
  );
