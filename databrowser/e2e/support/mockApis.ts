// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import type { Page, Route } from '@playwright/test';
import { answerKeycloak, type KeycloakSession } from './mockKeycloak';

// The browser tests never reach a live endpoint: the catalog and the content
// API answer with recorded, trimmed responses (e2e/fixtures), the timeseries
// API with records made up from the request, and every other request off the
// app's own origin is aborted. Keycloak answers that nobody is signed in, or
// that a person is (mockKeycloak.ts): an unreachable one would hold every
// data request for the seconds the app waits to know who asks.

const fixture = (name: string): unknown =>
  JSON.parse(
    readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8')
  );

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });

const catalogResponses: [RegExp, string][] = [
  [/^\/v1\/datasets$/, 'catalog-datasets.json'],
  [
    /^\/v1\/datasets\/parking-stations\.sta\.facilities-timeseries$/,
    'catalog-dataset.json',
  ],
  [/^\/v1\/collections$/, 'catalog-collections.json'],
  [/^\/v1\/collections\/parking-stations$/, 'catalog-collection.json'],
  [
    /^\/v1\/data-services\/opendatahub-timeseries-api$/,
    'catalog-data-service.json',
  ],
];

const tourismResponses: [RegExp, string][] = [
  [/^\/v1\/Source$/, 'tourism-sources.json'],
  [/^\/v1\/Publisher$/, 'tourism-publishers.json'],
];

// A dataset the catalog serves by its id alone, from the facts a viewer is
// chosen by
export interface MockCatalogDataset {
  id: string;
  standard: { name: string; entity?: string; version?: string };
  nature: 'static' | 'realtime' | 'archive';
  mediaType: string;
  accessURL: string;
}

const catalogDatasetDetail = (dataset: MockCatalogDataset) => ({
  ...dataset,
  collectionId: dataset.id.split('.')[0],
  detail: { en: { title: dataset.id } },
  hasLanguage: ['en'],
  providers: [],
  lifecycle: 'supported',
});

const answerFromFixtures = (
  route: Route,
  table: [RegExp, string][],
  datasets: MockCatalogDataset[] = []
) => {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/v1/tools') {
    return json(route, { items: [] });
  }
  const dataset = datasets.find(({ id }) => pathname === `/v1/datasets/${id}`);
  if (dataset) {
    return json(route, catalogDatasetDetail(dataset));
  }
  const match = table.find(([path]) => path.test(pathname));
  return match
    ? json(route, fixture(match[1]))
    : json(route, { title: 'Not Found', status: 404 }, 404);
};

// Stations the timeseries API knows when a request names none, as the list of
// the add drawer asks for every active station of a data type
export const knownStationCount = 150;
const stationCode = (index: number) => `S${String(index).padStart(3, '0')}`;
export const stationCodes = (count: number) =>
  Array.from({ length: count }, (_, index) => stationCode(index + 1));

const quoted = /"([^"]+)"/g;
const requestedStations = (where: string): string[] => {
  const list = /scode\.(?:in\.\(([^)]*)\)|eq\.("[^"]+"))/.exec(where);
  if (!list) {
    return stationCodes(knownStationCount);
  }
  return [...(list[1] ?? list[2]).matchAll(quoted)].map((found) => found[1]);
};

// A data type the timeseries API serves for every station; its value, when
// not given, is a number that changes with the station and the time
export interface MockDataType {
  tname: string;
  tdescription?: string;
  tunit?: string;
  mvalue?: unknown;
}

// What the timeseries API makes its records of
interface TimeseriesData {
  stationName: (scode: string) => string;
  dataTypes: MockDataType[];
}

const defaultData: TimeseriesData = {
  stationName: (scode) => `Parking ${scode}`,
  dataTypes: [{ tname: 'free' }, { tname: 'occupied' }],
};

const measurement = (
  data: TimeseriesData,
  stype: string,
  scode: string,
  type: MockDataType,
  time: Date,
  index: number
) => ({
  _timestamp: time.toISOString(),
  stype,
  scode,
  sname: data.stationName(scode),
  sorigin: 'skidata',
  sactive: true,
  scoordinate: { srid: 4326, x: 11.3 + index / 1000, y: 46.5 },
  tname: type.tname,
  tdescription: type.tdescription ?? type.tname,
  ttype: 'Instantaneous',
  tunit: type.tunit ?? '',
  mperiod: 600,
  mvalidtime: time.toISOString(),
  mvalue: type.mvalue ?? (index * 7) % 300,
});

const history = (
  data: TimeseriesData,
  stype: string,
  type: MockDataType,
  stations: string[],
  from: Date,
  to: Date
) => {
  const step = Math.max(600_000, (to.getTime() - from.getTime()) / 48);
  return stations.flatMap((scode, index) =>
    Array.from(
      { length: Math.floor((to.getTime() - from.getTime()) / step) },
      (_, point) =>
        measurement(
          data,
          stype,
          scode,
          type,
          new Date(from.getTime() + point * step),
          index + point
        )
    )
  );
};

// /v2/flat/<stype>[/<type>[/latest | /<from>/<to>]]
const answerTimeseries = (route: Route, data: TimeseriesData) => {
  const url = new URL(route.request().url());
  const [, , , stypeSegment, typeSegment, ...range] = url.pathname
    .split('/')
    .map(decodeURIComponent);
  if (!url.pathname.startsWith('/v2/flat/')) {
    return json(route, { message: 'Not Found' }, 404);
  }
  const stype = stypeSegment === '*' ? 'ParkingFacility' : stypeSegment;
  const types =
    typeSegment == null || typeSegment === '*'
      ? data.dataTypes
      : [
          data.dataTypes.find(({ tname }) => tname === typeSegment) ?? {
            tname: typeSegment,
          },
        ];
  const stations = requestedStations(url.searchParams.get('where') ?? '');
  const limit = Number(url.searchParams.get('limit') ?? -1);
  const records =
    range.length === 2
      ? types.flatMap((type) =>
          history(
            data,
            stype,
            type,
            stations,
            new Date(range[0]),
            new Date(range[1])
          )
        )
      : stations.flatMap((scode, index) =>
          types.map((type) =>
            measurement(data, stype, scode, type, new Date(), index)
          )
        );
  return json(route, {
    offset: 0,
    limit,
    data: limit > 0 ? records.slice(0, limit) : records,
  });
};

export interface MockOptions {
  // Whether a person is signed in at Keycloak; not by default
  keycloak?: KeycloakSession;
  // The name of a station by its code; `Parking <code>` by default
  stationName?: (scode: string) => string;
  // The data types of every station; free and occupied by default
  dataTypes?: MockDataType[];
  // Datasets the catalog serves by id besides its recorded ones
  catalogDatasets?: MockCatalogDataset[];
}

export const mockApis = async (
  page: Page,
  {
    keycloak = 'signed-out',
    stationName = defaultData.stationName,
    dataTypes = defaultData.dataTypes,
    catalogDatasets = [],
  }: MockOptions = {}
) => {
  await page.route(
    (url) => !['localhost', '127.0.0.1'].includes(url.hostname),
    (route) => {
      const { hostname } = new URL(route.request().url());
      const keycloakAnswer = answerKeycloak(route, page, keycloak);
      if (keycloakAnswer) {
        return keycloakAnswer;
      }
      if (hostname.startsWith('catalog.')) {
        return answerFromFixtures(route, catalogResponses, catalogDatasets);
      }
      if (hostname.startsWith('tourism.')) {
        return answerFromFixtures(route, tourismResponses);
      }
      if (hostname.startsWith('mobility.')) {
        return answerTimeseries(route, { stationName, dataTypes });
      }
      return route.abort('blockedbyclient');
    }
  );
};
