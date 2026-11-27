// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { beforeEach, expect, it, vi } from 'vitest';
import latest from '../../../pages/__fixtures__/configuredBodies/parking-station-latest.json';
import { ChartsPageName } from '../../timeseries/chartsRoute';
import { decodeChartsState } from '../../timeseries/chartsUrlState';
import { toSeriesSummary } from '../../timeseries/rows';
import { seriesKey } from '../../timeseries/seriesKey';
import { stationChartSeries, stationChartsLocation } from './rowActions';

const api = vi.hoisted(() => ({ fetchStationLatest: vi.fn() }));

vi.mock('../../timeseries/timeseriesApi', () => ({
  fetchStationLatest: api.fetchStationLatest,
}));

const [occupied, free] = latest.data.filter((row) => row.scode === '113');

beforeEach(() => {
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
  seriesKey({ stype: 'ParkingStation', scode: '113', tname, mperiod });

it('opens the charts page with the series of the station asked for', async () => {
  const location = await stationChartsLocation('ParkingStation', '113');
  expect(api.fetchStationLatest).toHaveBeenCalledWith('ParkingStation', '113');
  expect(location).toMatchObject({ name: ChartsPageName });
});

it('lists no series for a station with only JSON values', async () => {
  api.fetchStationLatest.mockResolvedValue(
    [{ ...free, tname: 'forecast', mvalue: { predictions: [] } }].map(
      toSeriesSummary
    )
  );
  expect(await stationChartSeries('ParkingStation', '113')).toEqual([]);
});

it('sends the number and text series of the station to the charts', async () => {
  const location = await stationChartsLocation('ParkingStation', '113');
  const { panels } = decodeChartsState(
    (location as { query: Record<string, string | string[]> }).query
  );
  expect(panels.flatMap((panel) => panel.keys)).toEqual([
    key('occupied'),
    key('free'),
    key('occupancy-level'),
  ]);
});
