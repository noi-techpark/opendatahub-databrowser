// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { AxiosAdapter, AxiosError } from 'axios';
import {
  catalog,
  fixture,
  http,
  recordedAdapter,
  type RecordedCatalogDataset,
} from '../../../../pages/__fixtures__/recordedHttp';

// One station type cut to two origins, as the catalog seeds it (ADR 0042):
// origin A has station 105 of the recorded responses, origin B station 900.
// The timeseries API answers by the fixed query each request carries.

const FLAT = 'https://mobility.api.opendatahub.com/v2/flat/ParkingStation';

const catalogDataset = (
  id: string,
  base: string,
  path: string,
  origin: string
): RecordedCatalogDataset => ({
  ...catalog.datasets.find((d) => d.id === base)!,
  id,
  accessURL: `${FLAT}${path}?where=sorigin.eq.${origin}`,
});

export const originCatalogDatasets = [
  catalogDataset(
    'parking-stations.a.static',
    'parking-stations.inventory',
    '',
    'A'
  ),
  catalogDataset(
    'parking-stations.a.timeseries',
    'parking-stations.latest',
    '/*/latest',
    'A'
  ),
  catalogDataset(
    'parking-stations.b.static',
    'parking-stations.inventory',
    '',
    'B'
  ),
  catalogDataset(
    'parking-stations.b.timeseries',
    'parking-stations.latest',
    '/*/latest',
    'B'
  ),
];

type Row = { scode: string; tname: string; mperiod: number } & Record<
  string,
  unknown
>;

const recorded = fixture<{ data: Row[] }>('parking-station-record.json').data;

const rowsOf: Record<string, Row[]> = {
  A: recorded.map((row) => ({ ...row, sorigin: 'A' })),
  B: recorded.map((row) => ({
    ...row,
    scode: '900',
    sname: 'B garage',
    sorigin: 'B',
  })),
};

// A station across station types, as a search by name or code lists it
const stationsOf = (origin: string) => [
  ...new Map(
    rowsOf[origin].map((row) => [
      row.scode,
      {
        stype: 'ParkingStation',
        scode: row.scode,
        sname: row.sname,
        sorigin: origin,
        sactive: true,
      },
    ])
  ).values(),
];

// One station's series, asked by its code alone: the origin that holds it
const stationRows = (scode: string) =>
  Object.values(rowsOf)
    .flat()
    .filter((row) => row.scode === scode);

const matching = (rows: Row[], where: string, types: string) =>
  rows.filter(
    (row) =>
      (!/scode\./.test(where) || where.includes(`"${row.scode}"`)) &&
      (!/mperiod\./.test(where) || where.includes(String(row.mperiod))) &&
      (types === '*' || types.split(',').includes(row.tname))
  );

const answer = (url: URL): unknown => {
  const where = url.searchParams.get('where') ?? '';
  const origin = /sorigin\.eq\.(\w+)/.exec(where)?.[1];
  const station = /^scode\.eq\."([^"]+)"$/.exec(where)?.[1];
  const [, , , stype, types, at] = url.pathname.split('/');
  if (stype === '*' && types == null && origin != null) {
    return { offset: 0, limit: 50, data: stationsOf(origin) };
  }
  if (station != null && at === 'latest') {
    return { offset: 0, limit: -1, data: stationRows(station) };
  }
  if (origin == null) return undefined;
  // The station list of the inventory is the recorded one
  if (types == null) return undefined;
  const rows = matching(rowsOf[origin] ?? [], where, types);
  if (at !== 'latest') {
    // A history: two values of the one series asked for
    return {
      offset: 0,
      limit: -1,
      data:
        rows.length === 0
          ? []
          : [
              { mvalidtime: '2026-11-26T10:00:00.000Z', mvalue: 1 },
              { mvalidtime: '2026-11-26T11:00:00.000Z', mvalue: 2 },
            ],
    };
  }
  const limit = Number(url.searchParams.get('limit') ?? 200);
  return { offset: 0, limit, data: limit > 0 ? rows.slice(0, limit) : rows };
};

/** The recorded responses, with the answers of the two origins first. */
export const originAdapter = (Error: typeof AxiosError): AxiosAdapter => {
  const others = recordedAdapter(Error);
  return async (config) => {
    if (!/^https?:/.test(config.url ?? '')) return others(config);
    const url = new URL(config.url!);
    const data = answer(url);
    if (data === undefined) return others(config);
    http.served.push(`${url.pathname}${url.search}`);
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  };
};
