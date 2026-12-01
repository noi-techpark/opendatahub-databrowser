// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { AxiosAdapter, AxiosError } from 'axios';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Recorded responses of the catalog and the data APIs for the page tests.
// The axios mock of a test file installs `recordedAdapter`; it must not import
// the app, which imports axios.

export const fixture = <T>(name: string): T =>
  JSON.parse(
    readFileSync(resolve(__dirname, 'configuredBodies', name), 'utf8')
  ) as T;

interface Recorded {
  id: string;
}

export type RecordedDistribution = Recorded & {
  standard: { name: string; version?: string; entity?: string };
  nature: string;
  accessURL: string;
};

export const catalog = fixture<{
  distributions: RecordedDistribution[];
  dataServices: Recorded[];
  datasets: Recorded[];
}>('catalog.json');

const byId = <T extends Recorded>(items: T[], id: string) =>
  items.find((item) => item.id === decodeURIComponent(id));

export const answerRecorded = (url: URL): unknown => {
  const path = url.pathname;
  if (path in http.answers) {
    return http.answers[path];
  }
  // A history request, whatever its range
  const history = /^(\/v2\/flat\/[^/]+\/[^/]+)\/[^/]+\/[^/]+$/.exec(path);
  const select = `${history?.[1]}?select=${url.searchParams.get('select')}`;
  if (history != null && select in http.histories) {
    return http.histories[select];
  }
  const tail = path.split('/').at(-1)!;
  if (path.startsWith('/v1/distributions/')) {
    return byId(http.distributions, tail);
  }
  if (path === '/v1/distributions') {
    return { items: http.distributions, pagenumber: 1, totalPages: 1 };
  }
  if (path.startsWith('/v1/data-services/')) {
    return byId(catalog.dataServices, tail);
  }
  if (path.startsWith('/v1/datasets/')) {
    return byId(catalog.datasets, tail);
  }
  if (path === '/v1/datasets') {
    return { items: [], pagenumber: 1, totalPages: 1 };
  }
  if (path === '/v1/tools') {
    return { items: [] };
  }
  if (path === '/v1/Source' || path === '/v1/Publisher') {
    return [];
  }
  if (path === '/v1/PushResponseSearch') {
    return { Items: [] };
  }
  if (path === '/v1/Accommodation') {
    return fixture('accommodation-list.json');
  }
  if (path === '/v1/Accommodation/0D502BB9-5856-4D77-8C13-D2533602B2E7') {
    return fixture('accommodation-record.json');
  }
  if (path === '/v2/flat/ParkingStation') {
    return fixture('parking-station-list.json');
  }
  if (path === '/v2/flat/ParkingStation/*/latest') {
    const where = url.searchParams.get('where');
    return [
      'and(scode.eq."105")',
      'scode.eq."105"',
      'scode.in.("105")',
    ].includes(where ?? '')
      ? fixture('parking-station-record.json')
      : fixture('parking-station-latest.json');
  }
  return undefined;
};

export const http = {
  served: [] as string[],
  distributions: catalog.distributions,
  // Responses of a test, by path, in place of the recorded ones
  answers: {} as Record<string, unknown>,
  // History responses of a test for any range, by the path without the
  // range and the select: `/v2/flat/<stype>/<tname>?select=<fields>`
  histories: {} as Record<string, unknown>,
  // Requests of a test that fail, by path and query as `served` lists them
  failures: [] as string[],
  reset() {
    this.served = [];
    this.failures = [];
    this.distributions = catalog.distributions;
    this.answers = {};
    this.histories = {};
  },
};

export const recordedAdapter =
  (Error: typeof AxiosError): AxiosAdapter =>
  async (config) => {
    const url = new URL(
      /^https?:/.test(config.url!)
        ? config.url!
        : `${config.baseURL!.replace(/\/$/, '')}${config.url}`
    );
    for (const [key, value] of config.params instanceof URLSearchParams
      ? config.params
      : []) {
      url.searchParams.append(key, value);
    }
    const served = `${url.pathname}${url.search}`;
    http.served.push(served);
    const data = http.failures.includes(served)
      ? undefined
      : answerRecorded(url);
    if (data === undefined) {
      throw new Error(
        `No recorded response for ${url}`,
        'ERR_BAD_REQUEST',
        config,
        undefined,
        { status: 404, statusText: 'Not Found', data: {}, headers: {}, config }
      );
    }
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  };
