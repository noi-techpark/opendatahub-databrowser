// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { toSeriesSummary, type LatestRow } from '../../../rows';
import { pickableSeriesOf, type PickableSeries } from '../pickableSeries';
import { seriesSourcesOf } from '../seriesSources';
import { summary } from './summaries';

export const NOW = Date.UTC(2026, 11, 1, 16);

export const apiTime = (ms: number) =>
  new Date(ms).toISOString().replace('T', ' ').replace('Z', '+0000');

export const sources = seriesSourcesOf(
  [
    summary('weather.siag.timeseries', 'MeteoStation', 'sorigin.eq.SIAG', {
      providers: ['Province of Bolzano'],
    }),
    summary(
      'air.appabz.timeseries',
      'EnvironmentStation',
      'sorigin.eq.APPABZ',
      {
        providers: ['Province of Bolzano'],
      }
    ),
    summary('parking.sbb.timeseries', 'ParkingStation', 'sorigin.eq.SBB', {
      providers: ['Swiss Federal Railways (SBB)'],
    }),
  ],
  'en'
);

// A latest row as the API returns it with the panel's select
export const row = (
  patch: Partial<LatestRow> & { stype: string }
): LatestRow & { stype: string } => ({
  scode: 'S1',
  sname: 'Station 1',
  sorigin: 'SIAG',
  sactive: true,
  tname: 'air-temperature',
  tdescription: 'Air temperature',
  tunit: '°C',
  mperiod: 600,
  mvalue: 8.7,
  mvalidtime: apiTime(NOW - 10 * 60_000),
  ...patch,
});

export const pickables = (
  rows: (LatestRow & { stype: string })[]
): PickableSeries[] =>
  pickableSeriesOf(rows.map(toSeriesSummary), sources, NOW);
