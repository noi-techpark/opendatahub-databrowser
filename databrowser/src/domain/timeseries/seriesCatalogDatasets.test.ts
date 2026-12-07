// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogDatasetSummary } from '../catalog/types';
import {
  findSeriesCatalogDataset,
  findStationCatalogDataset,
  seriesCatalogDatasetsOf,
  stationCatalogDatasetsOf,
} from './seriesCatalogDatasets';
import type { SeriesScope } from './seriesScope';
import type { LatestQuery } from './timeseriesApi';
import {
  TimeseriesQuotaError,
  TimeseriesRequestError,
} from './timeseriesErrors';

const api = vi.hoisted(() => ({
  fetchLatest: vi.fn(),
  fetchHasStation: vi.fn(),
}));

vi.mock('./timeseriesApi', () => ({
  fetchLatest: api.fetchLatest,
  fetchHasStation: api.fetchHasStation,
}));

const MOBILITY = 'https://mobility.api.opendatahub.com/v2/flat';

// Two origins of one station type as the catalog seeds them (ADR 0042)
const summary = (
  id: string,
  nature: 'static' | 'realtime',
  path: string,
  origin: string,
  collectionId = 'parking-stations'
) =>
  ({
    id,
    collectionId,
    title: { en: id },
    standard: { name: 'opendatahub-timeseries', entity: 'ParkingStation' },
    nature,
    mediaType: 'application/json',
    accessURL: `${MOBILITY}/${path}?where=${encodeURIComponent(`sorigin.eq.${origin}`)}`,
  }) as unknown as CatalogDatasetSummary;

const summaries = [
  summary('parking-stations.sbb.static', 'static', 'ParkingStation', 'SBB'),
  summary('parking-stations.a22.static', 'static', 'ParkingStation', 'A22'),
  summary(
    'parking-stations.sbb.timeseries',
    'realtime',
    'ParkingStation/*/latest',
    'SBB'
  ),
  summary(
    'parking-stations.a22.timeseries',
    'realtime',
    'ParkingStation/*/latest',
    'A22'
  ),
  summary(
    'other.x.timeseries',
    'realtime',
    'ParkingStation/*/latest',
    'X',
    'other'
  ),
];

// The latest values of each origin: SBB has station 9, A22 station 105
const stationsOf: Record<string, string[]> = {
  'sorigin.eq.SBB': ['9'],
  'sorigin.eq.A22': ['105'],
  'sorigin.eq.X': [],
};

beforeEach(() => {
  api.fetchLatest.mockReset();
  api.fetchLatest.mockImplementation(async (query: LatestQuery) => ({
    rows: (stationsOf[String(query.scope.fixed.where)] ?? [])
      .filter((scode) => query.filters?.stations?.includes(scode))
      .map((scode) => ({ key: scode })),
  }));
  api.fetchHasStation.mockReset();
  api.fetchHasStation.mockImplementation(
    async (scope: SeriesScope, scode: string) =>
      (stationsOf[String(scope.fixed.where)] ?? []).includes(scode)
  );
});

describe('seriesCatalogDatasetsOf', () => {
  it('keeps the datasets whose records are series, each with its scope', () => {
    expect(
      seriesCatalogDatasetsOf(summaries).map(({ id, scope }) => [id, scope])
    ).toEqual([
      [
        'parking-stations.sbb.timeseries',
        { stype: 'ParkingStation', fixed: { where: 'sorigin.eq.SBB' } },
      ],
      [
        'parking-stations.a22.timeseries',
        { stype: 'ParkingStation', fixed: { where: 'sorigin.eq.A22' } },
      ],
      [
        'other.x.timeseries',
        { stype: 'ParkingStation', fixed: { where: 'sorigin.eq.X' } },
      ],
    ]);
  });
});

describe('findSeriesCatalogDataset', () => {
  const catalogDatasets = seriesCatalogDatasetsOf(summaries);

  it('asks each dataset of the station type for the station, one row, and takes the one that has it', async () => {
    const found = await findSeriesCatalogDataset(catalogDatasets, {
      stype: 'ParkingStation',
      scode: '105',
    });
    expect(found?.id).toBe('parking-stations.a22.timeseries');
    expect(api.fetchLatest.mock.calls.map(([q]) => q)).toEqual(
      catalogDatasets.map(({ scope }) => ({
        scope,
        filters: { stations: ['105'] },
        limit: 1,
      }))
    );
  });

  it('asks only the datasets of the collection when it is known', async () => {
    await findSeriesCatalogDataset(catalogDatasets, {
      stype: 'ParkingStation',
      scode: '9',
      collectionId: 'parking-stations',
    });
    expect(api.fetchLatest).toHaveBeenCalledTimes(2);
  });

  it('finds none for a station no dataset holds, or of another type', async () => {
    expect(
      await findSeriesCatalogDataset(catalogDatasets, {
        stype: 'ParkingStation',
        scode: '404',
      })
    ).toBeUndefined();
    expect(
      await findSeriesCatalogDataset(catalogDatasets, {
        stype: 'EChargingStation',
        scode: '9',
      })
    ).toBeUndefined();
  });
});

describe('findStationCatalogDataset', () => {
  const catalogDatasets = stationCatalogDatasetsOf(summaries);

  it('keeps the datasets whose records are stations', () => {
    expect(catalogDatasets.map(({ id }) => id)).toEqual([
      'parking-stations.sbb.static',
      'parking-stations.a22.static',
    ]);
  });

  it('asks each station dataset of the collection for the station and takes the one that lists it', async () => {
    const found = await findStationCatalogDataset(catalogDatasets, {
      stype: 'ParkingStation',
      scode: '105',
      collectionId: 'parking-stations',
    });
    expect(found?.id).toBe('parking-stations.a22.static');
    expect(
      api.fetchHasStation.mock.calls.map(([scope, scode]) => [scope, scode])
    ).toEqual(catalogDatasets.map(({ scope }) => [scope, '105']));
  });

  it('finds none for a station no inventory lists, or that a closed origin refuses', async () => {
    expect(
      await findStationCatalogDataset(catalogDatasets, {
        stype: 'ParkingStation',
        scode: '404',
      })
    ).toBeUndefined();
    api.fetchHasStation.mockRejectedValue(
      new TimeseriesRequestError('request-failed', { status: 403 })
    );
    expect(
      await findStationCatalogDataset(catalogDatasets, {
        stype: 'ParkingStation',
        scode: '9',
      })
    ).toBeUndefined();
  });

  it('fails when no inventory lists the station but one could not answer for a reason that may pass', async () => {
    const outage = new TimeseriesRequestError('request-failed', {
      status: 503,
    });
    api.fetchHasStation
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(outage);
    await expect(
      findStationCatalogDataset(catalogDatasets, {
        stype: 'ParkingStation',
        scode: '9',
      })
    ).rejects.toBe(outage);
    api.fetchHasStation.mockRejectedValue(
      new TimeseriesQuotaError('quota-exceeded')
    );
    await expect(
      findStationCatalogDataset(catalogDatasets, {
        stype: 'ParkingStation',
        scode: '9',
      })
    ).rejects.toBeInstanceOf(TimeseriesQuotaError);
  });
});
