// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { seriesKey } from '../../seriesKey';
import {
  groupByStationType,
  isShown,
  sortStationSeries,
} from './pickableSeries';
import { apiTime, NOW, pickables, row } from './__fixtures__/series';

describe('pickableSeriesOf', () => {
  it('names a series by the distribution resolved from its station type and origin', () => {
    const [series] = pickables([row({ stype: 'MeteoStation' })]);
    expect(series.key).toBe(
      'weather.siag.timeseries@MeteoStation~S1~air-temperature~600'
    );
    expect(series.source?.provider).toBe('Province of Bolzano');
    expect(series.placed).toEqual({
      key: series.key,
      distribution: 'weather.siag.timeseries',
      kind: 'number',
      unit: '°C',
    });
    expect(series.freshness.stale).toBe(false);
    expect(series.active).toBe(true);
  });

  it('cannot place a series no distribution holds, and keys it by its series key', () => {
    const [series] = pickables([
      row({ stype: 'MeteoStation', sorigin: 'EURAC' }),
    ]);
    expect(series.source).toBeUndefined();
    expect(series.placed).toBeUndefined();
    expect(series.key).toBe('MeteoStation~S1~air-temperature~600');
  });

  it('keeps stale and not active apart', () => {
    const [stale, inactive] = pickables([
      row({
        stype: 'MeteoStation',
        scode: 'A',
        mvalidtime: apiTime(NOW - 3 * 86_400_000),
      }),
      row({ stype: 'MeteoStation', scode: 'B', sactive: false }),
    ]);
    expect([stale.freshness.stale, stale.active]).toEqual([true, true]);
    expect([inactive.freshness.stale, inactive.active]).toEqual([false, false]);
  });

  it('lists a JSON series by its leaves', () => {
    const series = pickables([
      row({
        stype: 'ParkingStation',
        sorigin: 'SBB',
        tname: 'plugs',
        tunit: '',
        mvalue: { a: 1, b: 'free' },
      }),
    ]);
    expect(series.map((s) => [s.info.label, s.placed?.kind])).toEqual([
      ['Air temperature › a', 'number'],
      ['Air temperature › b', 'string'],
    ]);
  });

  it('knows a series on the charts with or without its distribution in the key', () => {
    const [series] = pickables([row({ stype: 'MeteoStation' })]);
    expect(isShown(series, new Set([seriesKey(series.info.ref)]))).toBe(true);
    expect(isShown(series, new Set())).toBe(false);
  });
});

describe('sortStationSeries', () => {
  it('puts fresh series first, then orders by name and period', () => {
    const sorted = sortStationSeries(
      pickables([
        row({
          stype: 'MeteoStation',
          tname: 'b',
          tdescription: '',
          mvalidtime: apiTime(NOW - 3 * 86_400_000),
        }),
        row({
          stype: 'MeteoStation',
          tname: 'c',
          tdescription: '',
          mperiod: 3600,
        }),
        row({
          stype: 'MeteoStation',
          tname: 'c',
          tdescription: '',
          mperiod: 600,
        }),
        row({
          stype: 'MeteoStation',
          tname: 'a',
          tdescription: '',
          mvalidtime: apiTime(NOW - 3 * 86_400_000),
        }),
      ])
    );
    expect(
      sorted.map((s) => `${s.info.ref.tname}/${s.info.ref.mperiod}`)
    ).toEqual(['c/600', 'c/3600', 'a/600', 'b/600']);
  });
});

describe('groupByStationType', () => {
  it('groups by station type, types and stations in name order', () => {
    const groups = groupByStationType(
      pickables([
        row({ stype: 'MeteoStation', scode: '2', sname: 'Brixen' }),
        row({
          stype: 'EnvironmentStation',
          scode: '9',
          sname: 'Bozen',
          sorigin: 'APPABZ',
        }),
        row({ stype: 'MeteoStation', scode: '1', sname: 'Auer' }),
      ])
    );
    expect(
      groups.map((g) => [g.stype, g.series.map((s) => s.stationName)])
    ).toEqual([
      ['EnvironmentStation', ['Bozen']],
      ['MeteoStation', ['Auer', 'Brixen']],
    ]);
  });

  it('puts the fresh series of a group before the stale, whatever the API order', () => {
    const groups = groupByStationType(
      pickables([
        row({
          stype: 'MeteoStation',
          scode: '1',
          sname: 'Auer',
          mvalidtime: apiTime(Date.UTC(2007, 0, 1)),
        }),
        row({
          stype: 'MeteoStation',
          scode: '3',
          sname: 'Corvara',
          mvalidtime: apiTime(Date.UTC(2021, 0, 1)),
        }),
        row({ stype: 'MeteoStation', scode: '2', sname: 'Brixen' }),
      ])
    );
    expect(groups[0].series.map((s) => s.stationName)).toEqual([
      'Brixen',
      'Auer',
      'Corvara',
    ]);
  });
});
