// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { beforeEach, describe, expect, it, vi } from 'vitest';
import latest from '../../../pages/__fixtures__/configuredBodies/parking-station-latest.json';
import { ChartsPageName } from '../../timeseries/chartsRoute';
import { decodeChartsState } from '../../timeseries/chartsUrlState';
import { toSeriesSummary } from '../../timeseries/rows';
import { seriesKey } from '../../timeseries/seriesKey';
import {
  showSeriesInCharts,
  showStationInCharts,
  stationChartSeries,
} from './rowActions';
import type { SeriesRow } from './series/seriesRows';

const api = vi.hoisted(() => ({
  fetchStationLatest: vi.fn(),
  loadSeriesDistribution: vi.fn(),
}));

vi.mock('../../timeseries/timeseriesApi', () => ({
  fetchStationLatest: api.fetchStationLatest,
}));

vi.mock('../../timeseries/seriesDistributions', () => ({
  loadSeriesDistribution: api.loadSeriesDistribution,
}));

const sbb = {
  id: 'parking-stations.sbb.timeseries',
  scope: { stype: 'ParkingStation', fixed: { where: 'sorigin.eq.SBB' } },
};

const [occupied, free] = latest.data.filter((row) => row.scode === '113');

beforeEach(() => {
  api.loadSeriesDistribution.mockResolvedValue(sbb);
  api.fetchStationLatest.mockResolvedValue(
    [
      occupied,
      free,
      { ...free, tname: 'occupancy-level', mvalue: 'LOW' },
      { ...free, tname: 'forecast', mvalue: { predictions: [] } },
    ].map(toSeriesSummary)
  );
});

const key = (tname: string, mperiod = 300) =>
  `${sbb.id}@${seriesKey({ stype: 'ParkingStation', scode: '113', tname, mperiod })}`;

const keysOf = (location: unknown) =>
  decodeChartsState(
    (location as { query: Record<string, string | string[]> }).query
  ).panels.flatMap((panel) => panel.keys);

const station = { stype: 'ParkingStation', scode: '113' };

describe('Show in charts of a station', () => {
  it('reads the station within the scope of the distribution that holds it', async () => {
    const location = await showStationInCharts.run(station, {});
    expect(api.loadSeriesDistribution).toHaveBeenCalledWith(station);
    expect(api.fetchStationLatest).toHaveBeenCalledWith(sbb.scope, '113');
    expect(location).toMatchObject({ name: ChartsPageName });
  });

  it('sends the number and text series, named with that distribution', async () => {
    expect(keysOf(await showStationInCharts.run(station, {}))).toEqual([
      key('occupied'),
      key('free'),
      key('occupancy-level'),
    ]);
  });

  it('sends nothing for a station no series distribution holds, or with only JSON values', async () => {
    api.loadSeriesDistribution.mockResolvedValueOnce(undefined);
    expect(await stationChartSeries(station)).toEqual([]);
    api.fetchStationLatest.mockResolvedValue(
      [{ ...free, tname: 'forecast', mvalue: { predictions: [] } }].map(
        toSeriesSummary
      )
    );
    expect(await stationChartSeries(station)).toEqual([]);
  });
});

describe('Show in charts of a series row', () => {
  const row = (patch: Partial<SeriesRow>) =>
    ({
      key: seriesKey({
        stype: 'ParkingStation',
        scode: '113',
        tname: 'free',
        mperiod: 300,
      }),
      stationCode: '113',
      kind: 'number',
      unit: 'spaces',
      value: 3,
      ...patch,
    }) as SeriesRow;

  it('names the series with the distribution that holds its station', async () => {
    const holder = vi.fn(async () => sbb.id);
    expect(keysOf(await showSeriesInCharts(holder).run(row({}), {}))).toEqual([
      key('free'),
    ]);
    expect(holder).toHaveBeenCalledWith('113');
  });

  it('sends the leaves of a JSON series', async () => {
    const location = await showSeriesInCharts(async () => sbb.id).run(
      row({ kind: 'json', value: { a: 1, b: 'x' } }),
      {}
    );
    expect(keysOf(location)).toEqual([`${key('free')}~a`, `${key('free')}~b`]);
  });

  it('fails when no distribution holds the station', async () => {
    await expect(
      showSeriesInCharts(async () => undefined).run(row({}), {})
    ).rejects.toThrow('No distribution');
  });
});
