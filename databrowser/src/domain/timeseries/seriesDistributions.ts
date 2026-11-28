// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { loadDistributionSummaries } from '../catalog/catalogApi';
import { DistributionSummary } from '../catalog/types';
import { resolveViewer } from '../viewers/registry';
import { SeriesScope, seriesScopeOf } from './seriesScope';
import { fetchLatest } from './timeseriesApi';

/** A distribution whose records are series, with the scope that holds them. */
export interface SeriesDistribution {
  id: string;
  title: DistributionSummary['title'];
  datasetId: string;
  scope: SeriesScope;
}

const isSeries = (summary: DistributionSummary) => {
  const resolution = resolveViewer(summary);
  return (
    resolution.kind === 'viewer' &&
    resolution.viewer.capabilities.charts === 'series'
  );
};

export const seriesDistributionsOf = (
  summaries: readonly DistributionSummary[]
): SeriesDistribution[] =>
  summaries.filter(isSeries).flatMap((summary) => {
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

/**
 * The series distribution that holds a station, for a series named without
 * its distribution: each candidate of the station type (of the dataset, when
 * known) is asked for the station's latest values within its own scope, one
 * row; the one that answers with a row holds it.
 */
export const findSeriesDistribution = async (
  distributions: readonly SeriesDistribution[],
  station: { stype: string; scode: string; datasetId?: string },
  signal?: AbortSignal
): Promise<SeriesDistribution | undefined> => {
  const candidates = distributions.filter(
    ({ scope, datasetId }) =>
      scope.stype === station.stype &&
      (station.datasetId == null || datasetId === station.datasetId)
  );
  // A candidate that cannot be read (a closed origin, an outage) does not hold
  // the series for this lookup, and does not hide one that does
  const holds = await Promise.allSettled(
    candidates.map(
      async ({ scope }) =>
        (
          await fetchLatest(
            { scope, filters: { stations: [station.scode] }, limit: 1 },
            signal
          )
        ).rows.length > 0
    )
  );
  return candidates.find(
    (_, i) => holds[i].status === 'fulfilled' && holds[i].value
  );
};

/** findSeriesDistribution over the catalog's distributions, loaded once. */
export const loadSeriesDistribution = async (station: {
  stype: string;
  scode: string;
  datasetId?: string;
}): Promise<SeriesDistribution | undefined> =>
  findSeriesDistribution(
    seriesDistributionsOf(await loadDistributionSummaries()),
    station
  );
