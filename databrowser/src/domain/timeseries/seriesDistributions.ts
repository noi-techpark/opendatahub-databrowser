// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { loadDistributionSummaries } from '../catalog/catalogApi';
import { chartsOf } from '../catalog/distributionCharts';
import type { Capabilities } from '../catalog/viewerContract';
import { DistributionSummary } from '../catalog/types';
import { SeriesScope, seriesScopeOf } from './seriesScope';
import { fetchHasStation, fetchLatest } from './timeseriesApi';
import { isQuotaError, isRetriable } from './timeseriesErrors';

/**
 * A distribution of a station type whose records are series or stations,
 * with the scope that holds them.
 */
export interface ScopedDistribution {
  id: string;
  title: DistributionSummary['title'];
  datasetId: string;
  scope: SeriesScope;
}

export interface Station {
  stype: string;
  scode: string;
  datasetId?: string;
}

const scopedDistributionsOf = (
  summaries: readonly DistributionSummary[],
  records: Exclude<Capabilities['charts'], 'none'>
): ScopedDistribution[] =>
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
              datasetId: summary.datasetId,
              scope,
            },
          ];
    });

export const seriesDistributionsOf = (
  summaries: readonly DistributionSummary[]
): ScopedDistribution[] => scopedDistributionsOf(summaries, 'series');

export const stationDistributionsOf = (
  summaries: readonly DistributionSummary[]
): ScopedDistribution[] => scopedDistributionsOf(summaries, 'stations');

type Holds = (
  scope: SeriesScope,
  scode: string,
  signal?: AbortSignal
) => Promise<boolean>;

interface Lookup {
  holder?: ScopedDistribution;
  failures: unknown[];
}

// Each candidate of the station type (of the dataset, when known) is asked
// for the station within its own scope, one row; the one that answers with a
// row holds it. A candidate that cannot be read (a closed origin, an outage)
// does not hide one that does
const findHolder = async (
  distributions: readonly ScopedDistribution[],
  station: Station,
  holds: Holds,
  signal?: AbortSignal
): Promise<Lookup> => {
  const candidates = distributions.filter(
    ({ scope, datasetId }) =>
      scope.stype === station.stype &&
      (station.datasetId == null || datasetId === station.datasetId)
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
 * The series distribution that holds a station, for a series named without
 * its distribution: the one with a latest value of the station.
 */
export const findSeriesDistribution = async (
  distributions: readonly ScopedDistribution[],
  station: Station,
  signal?: AbortSignal
): Promise<ScopedDistribution | undefined> =>
  (await findHolder(distributions, station, holdsSeries, signal)).holder;

/**
 * The station distribution whose inventory lists a station, where a series
 * page leads to its station. When none lists it but one could not answer for
 * a reason that may pass (an outage, the quota), the lookup fails rather than
 * report a station no inventory lists.
 */
export const findStationDistribution = async (
  distributions: readonly ScopedDistribution[],
  station: Station,
  signal?: AbortSignal
): Promise<ScopedDistribution | undefined> => {
  const { holder, failures } = await findHolder(
    distributions,
    station,
    fetchHasStation,
    signal
  );
  const passing = failures.find((err) => isRetriable(err) || isQuotaError(err));
  if (holder == null && passing != null) throw passing;
  return holder;
};

/** findSeriesDistribution over the catalog's distributions, loaded once. */
export const loadSeriesDistribution = async (
  station: Station
): Promise<ScopedDistribution | undefined> =>
  findSeriesDistribution(
    seriesDistributionsOf(await loadDistributionSummaries()),
    station
  );

/** findStationDistribution over the catalog's distributions, loaded once. */
export const loadStationDistribution = async (
  station: Station,
  signal?: AbortSignal
): Promise<ScopedDistribution | undefined> =>
  findStationDistribution(
    stationDistributionsOf(await loadDistributionSummaries()),
    station,
    signal
  );
