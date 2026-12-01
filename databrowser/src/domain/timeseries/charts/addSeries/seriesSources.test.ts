// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  resolveSource,
  seriesSourcesOf,
  stationTypesOf,
} from './seriesSources';
import { summary } from './__fixtures__/summaries';

const summaries = [
  summary(
    'parking-stations.sbb.timeseries',
    'ParkingStation',
    'sorigin.eq.SBB',
    {
      providers: ['Swiss Federal Railways (SBB)'],
    }
  ),
  summary(
    'parking-stations.bolzano.timeseries',
    'ParkingStation',
    'sorigin.in.(FAMAS,"Municipality Bolzano")',
    { providers: ['Municipality of Bolzano'] }
  ),
  summary('weather.eurac.timeseries', 'MeteoStation', 'sorigin.eq.EURAC', {
    lifecycle: 'deprecated',
    providers: ['Eurac Research'],
  }),
  summary('weather.eurac-v2.timeseries', 'MeteoStation', 'sorigin.eq.EURAC', {
    providers: ['Eurac Research'],
  }),
  summary('parking-stations.inventory', 'ParkingStation', 'sorigin.eq.SBB', {
    nature: 'static',
  }),
  summary('odd.timeseries', 'OddStation', 'sorigin.ire.x'),
];

const sources = seriesSourcesOf(summaries, 'en');

describe('seriesSourcesOf', () => {
  it('keeps the series distributions, titled, with their providers and fixed where', () => {
    expect(
      sources.map(({ id, stype, provider, where }) => ({
        id,
        stype,
        provider,
        where,
      }))
    ).toEqual([
      {
        id: 'weather.eurac-v2.timeseries',
        stype: 'MeteoStation',
        provider: 'Eurac Research',
        where: 'sorigin.eq.EURAC',
      },
      {
        id: 'weather.eurac.timeseries',
        stype: 'MeteoStation',
        provider: 'Eurac Research',
        where: 'sorigin.eq.EURAC',
      },
      {
        id: 'odd.timeseries',
        stype: 'OddStation',
        provider: 'odd.timeseries title',
        where: 'sorigin.ire.x',
      },
      {
        id: 'parking-stations.bolzano.timeseries',
        stype: 'ParkingStation',
        provider: 'Municipality of Bolzano',
        where: 'sorigin.in.(FAMAS,"Municipality Bolzano")',
      },
      {
        id: 'parking-stations.sbb.timeseries',
        stype: 'ParkingStation',
        provider: 'Swiss Federal Railways (SBB)',
        where: 'sorigin.eq.SBB',
      },
    ]);
    expect(stationTypesOf(sources)).toEqual([
      'MeteoStation',
      'OddStation',
      'ParkingStation',
    ]);
  });
});

describe('resolveSource', () => {
  it('finds the distribution of a station type and origin', () => {
    expect(
      resolveSource(sources, { stype: 'ParkingStation', sorigin: 'SBB' })?.id
    ).toBe('parking-stations.sbb.timeseries');
    expect(
      resolveSource(sources, {
        stype: 'ParkingStation',
        sorigin: 'Municipality Bolzano',
      })?.id
    ).toBe('parking-stations.bolzano.timeseries');
  });

  it('keeps two providers of one station type apart', () => {
    expect(
      resolveSource(sources, { stype: 'ParkingStation', sorigin: 'FAMAS' })
        ?.provider
    ).toBe('Municipality of Bolzano');
  });

  it('prefers a supported distribution to a deprecated one of the same origin', () => {
    expect(
      resolveSource(sources, { stype: 'MeteoStation', sorigin: 'EURAC' })?.id
    ).toBe('weather.eurac-v2.timeseries');
  });

  it('reads the active flag and the code of the station where a fixed where names them', () => {
    const bikes = seriesSourcesOf(
      [
        summary(
          'bikes.active.timeseries',
          'BikeStation',
          'and(sorigin.eq.ALGORAB,sactive.eq.true,scode.in.(B1,B2))'
        ),
      ],
      'en'
    );
    const bike = { stype: 'BikeStation', sorigin: 'ALGORAB' };
    expect(
      resolveSource(bikes, { ...bike, scode: 'B1', sactive: true })?.id
    ).toBe('bikes.active.timeseries');
    expect(
      resolveSource(bikes, { ...bike, scode: 'B1', sactive: false })
    ).toBeUndefined();
    expect(
      resolveSource(bikes, { ...bike, scode: 'B3', sactive: true })
    ).toBeUndefined();
  });

  it('finds none for an unknown origin, another type or an unreadable fixed query', () => {
    expect(
      resolveSource(sources, { stype: 'ParkingStation', sorigin: 'Skidata' })
    ).toBeUndefined();
    expect(
      resolveSource(sources, { stype: 'MeteoStation', sorigin: 'SBB' })
    ).toBeUndefined();
    expect(
      resolveSource(sources, { stype: 'OddStation', sorigin: 'x' })
    ).toBeUndefined();
    expect(resolveSource(sources, { stype: 'ParkingStation' })).toBeUndefined();
  });
});
