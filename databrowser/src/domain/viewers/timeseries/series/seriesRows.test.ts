// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { toSeriesSummary } from '../../../timeseries/rows';
import { leafRows, seriesRows } from './seriesRows';

const occupied = toSeriesSummary({
  stype: 'ParkingStation',
  scode: '103',
  sname: 'Parking Walther',
  sactive: true,
  tname: 'occupied',
  tdescription: 'Occupied spaces',
  tunit: 'spaces',
  mperiod: 300,
  mvalue: 251,
  mvalidtime: '2026-11-25 11:49:00.000+0000',
});
const forecast = toSeriesSummary({
  stype: 'ParkingStation',
  scode: '103',
  tname: 'predictedForecastedOccupancy',
  ttype: 'Forecast',
  mperiod: 3600,
  mvalue: { forecast: { value: 90, model: 'gbm' }, hourly: [{ value: 82 }] },
});

describe('seriesRows', () => {
  it('has one row per series and counts the leaves of a JSON series', () => {
    const rows = seriesRows([occupied, forecast], new Set());
    expect(rows.map((r) => [r.key, r.leafCount, r.expanded])).toEqual([
      [occupied.key, undefined, false],
      [forecast.key, 3, false],
    ]);
    expect(rows[0]).toMatchObject({
      dataType: 'Occupied spaces',
      stationName: 'Parking Walther',
      stationActive: true,
      kind: 'number',
      unit: 'spaces',
      mperiod: 300,
      placed: { key: occupied.key, kind: 'number', unit: 'spaces' },
    });
    expect(rows[1]).toMatchObject({
      dataType: 'predictedForecastedOccupancy',
      forecast: true,
      kind: 'json',
      placed: undefined,
    });
  });

  it('lists the leaves of an expanded JSON series below it', () => {
    const rows = seriesRows([forecast, occupied], new Set([forecast.key]));
    expect(rows.map((r) => r.leaf ?? r.tname)).toEqual([
      'predictedForecastedOccupancy',
      'forecast.value',
      'forecast.model',
      'hourly.0.value',
      'occupied',
    ]);
    expect(rows[0].expanded).toBe(true);
    expect(rows[2]).toMatchObject({
      key: `${forecast.key}~forecast.model`,
      kind: 'string',
      value: 'gbm',
      unit: '',
      placed: { kind: 'string', unit: '' },
    });
  });

  it('has no leaves for a series that is not JSON', () => {
    expect(leafRows(occupied)).toEqual([]);
    expect(seriesRows([occupied], new Set([occupied.key]))[0].expanded).toBe(
      false
    );
  });
});
