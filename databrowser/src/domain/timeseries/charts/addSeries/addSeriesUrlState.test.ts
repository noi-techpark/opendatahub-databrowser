// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  AddSeriesState,
  decodeAddSeries,
  emptyAddSeries,
  encodeAddSeries,
  ownsAddSeriesKey,
} from './addSeriesUrlState';

describe('Add series URL state', () => {
  it('is closed without tb=add', () => {
    expect(decodeAddSeries({})).toBeUndefined();
    expect(decodeAddSeries({ tb: 'filters', 'a.q': 'Laurin' })).toBeUndefined();
    expect(encodeAddSeries(undefined)).toEqual({});
  });

  it.each<AddSeriesState>([
    emptyAddSeries(),
    {
      tab: 'timeseries',
      stationQuery: 'amba',
      typeQuery: 'temp',
      station: { stype: 'EChargingStation', scode: 'Neogy-AMPECO:78238' },
      dataType: 'air-temperature',
      stationFilter: 'bozen',
      filters: {
        stype: 'MeteoStation',
        catalogDatasets: ['a.timeseries', 'b.timeseries'],
        freshOnly: true,
        showInactive: true,
      },
      target: { panel: 'b' },
    },
    { ...emptyAddSeries(), target: 'new' },
  ])('reads back what it writes: %o', (state) => {
    expect(decodeAddSeries(encodeAddSeries(state))).toEqual(state);
  });

  it('writes nothing for the defaults', () => {
    expect(encodeAddSeries(emptyAddSeries())).toEqual({ tb: 'add' });
  });

  it('reads an older link: its dataset becomes a filter, the rest is dropped', () => {
    expect(
      decodeAddSeries({
        tb: ['add', 'x'],
        'a.d': 'parking-stations.sbb.timeseries',
        'a.active': '1',
        'a.o': '50',
        'a.q': 'Laurin',
      })
    ).toEqual({
      ...emptyAddSeries(),
      stationQuery: 'Laurin',
      filters: {
        ...emptyAddSeries().filters,
        catalogDatasets: ['parking-stations.sbb.timeseries'],
      },
    });
  });

  it('drops a station target it cannot split', () => {
    expect(
      decodeAddSeries({ tb: 'add', 'a.s': 'ParkingStation' })?.station
    ).toBeUndefined();
    expect(
      decodeAddSeries({ tb: 'add', 'a.s': ':105' })?.station
    ).toBeUndefined();
  });
});

it('owns every key it writes, so the charts page keeps only foreign ones', () => {
  const full: AddSeriesState = {
    tab: 'timeseries',
    stationQuery: 'q',
    typeQuery: 'tq',
    station: { stype: 'ParkingStation', scode: '105' },
    dataType: 'free',
    stationFilter: 'sq',
    filters: {
      stype: 'ParkingStation',
      catalogDatasets: ['a.b'],
      freshOnly: true,
      showInactive: true,
    },
    target: { panel: 'a' },
  };
  expect(
    Object.keys(encodeAddSeries(full)).filter((key) => !ownsAddSeriesKey(key))
  ).toEqual([]);
});
