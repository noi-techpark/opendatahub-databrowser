// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DistributionSummary } from '../catalog/types';
import {
  findSeriesDistribution,
  seriesDistributionsOf,
} from './seriesDistributions';
import type { LatestQuery } from './timeseriesApi';

const api = vi.hoisted(() => ({ fetchLatest: vi.fn() }));

vi.mock('./timeseriesApi', () => ({ fetchLatest: api.fetchLatest }));

const MOBILITY = 'https://mobility.api.opendatahub.com/v2/flat';

// Two origins of one station type as the catalog seeds them (ADR 0042)
const summary = (
  id: string,
  nature: 'static' | 'realtime',
  path: string,
  origin: string,
  datasetId = 'parking-stations'
) =>
  ({
    id,
    datasetId,
    title: { en: id },
    standard: { name: 'opendatahub-timeseries', entity: 'ParkingStation' },
    nature,
    mediaType: 'application/json',
    accessURL: `${MOBILITY}/${path}?where=${encodeURIComponent(`sorigin.eq.${origin}`)}`,
  }) as unknown as DistributionSummary;

const summaries = [
  summary('parking-stations.sbb.static', 'static', 'ParkingStation', 'SBB'),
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
});

describe('seriesDistributionsOf', () => {
  it('keeps the distributions whose records are series, each with its scope', () => {
    expect(
      seriesDistributionsOf(summaries).map(({ id, scope }) => [id, scope])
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

describe('findSeriesDistribution', () => {
  const distributions = seriesDistributionsOf(summaries);

  it('asks each distribution of the station type for the station, one row, and takes the one that has it', async () => {
    const found = await findSeriesDistribution(distributions, {
      stype: 'ParkingStation',
      scode: '105',
    });
    expect(found?.id).toBe('parking-stations.a22.timeseries');
    expect(api.fetchLatest.mock.calls.map(([q]) => q)).toEqual(
      distributions.map(({ scope }) => ({
        scope,
        filters: { stations: ['105'] },
        limit: 1,
      }))
    );
  });

  it('asks only the distributions of the dataset when it is known', async () => {
    await findSeriesDistribution(distributions, {
      stype: 'ParkingStation',
      scode: '9',
      datasetId: 'parking-stations',
    });
    expect(api.fetchLatest).toHaveBeenCalledTimes(2);
  });

  it('finds none for a station no distribution holds, or of another type', async () => {
    expect(
      await findSeriesDistribution(distributions, {
        stype: 'ParkingStation',
        scode: '404',
      })
    ).toBeUndefined();
    expect(
      await findSeriesDistribution(distributions, {
        stype: 'EChargingStation',
        scode: '9',
      })
    ).toBeUndefined();
  });
});
