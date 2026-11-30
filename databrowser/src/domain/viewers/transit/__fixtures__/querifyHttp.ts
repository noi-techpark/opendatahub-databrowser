// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { AxiosAdapter, AxiosError } from 'axios';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Answers of public-transport-querify for the tests, from the golden
// responses its own integration tests record; requests to any other host
// go to the adapter the test passes on. Like recordedHttp.ts, it must not
// import the app, which imports axios.

export const recorded = <T>(name: string): T =>
  JSON.parse(readFileSync(resolve(__dirname, `${name}.json`), 'utf8')) as T;

const prefix = '/public-transport-querify';

export const transit = {
  // Requests as `/<distribution>/<path>?<query>`, path segments decoded
  served: [] as string[],
  // Answers by the decoded path, `/<distribution>/stops/<id>`, or by the
  // path and its decoded query, `/<distribution>/<type>/<id>/refs?cursor=3`
  answers: {} as Record<string, unknown>,
  // Failures by the decoded path, or the path and its query: a status, or 0
  // for no answer at all
  failures: {} as Record<string, number>,
  // Paths whose answer never comes
  held: [] as string[],
  reset() {
    this.served = [];
    this.answers = {};
    this.failures = {};
    this.held = [];
  },
};

export const transitAdapter =
  (other: AxiosAdapter, Error: typeof AxiosError): AxiosAdapter =>
  async (config) => {
    const url = new URL(
      /^https?:/.test(config.url!)
        ? config.url!
        : `${config.baseURL!.replace(/\/$/, '')}${config.url}`
    );
    if (!url.pathname.startsWith(`${prefix}/`)) return other(config);
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    const query =
      config.params instanceof URLSearchParams
        ? decodeURIComponent(config.params.toString())
        : '';
    transit.served.push(query === '' ? path : `${path}?${query}`);
    if (transit.held.includes(path)) return new Promise(() => undefined);
    const status =
      transit.failures[`${path}?${query}`] ?? transit.failures[path];
    if (status === 0) {
      throw new Error('Network Error', 'ERR_NETWORK', config);
    }
    const data =
      status == null
        ? (transit.answers[`${path}?${query}`] ?? transit.answers[path])
        : undefined;
    if (data === undefined) {
      const failed = status ?? 404;
      throw new Error(
        `Request failed with status code ${failed}`,
        'ERR_BAD_RESPONSE',
        config,
        undefined,
        {
          status: failed,
          statusText: '',
          data: {
            title: 'Problem',
            status: failed,
            detail: `problem ${failed}`,
          },
          headers: {},
          config,
        }
      );
    }
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  };
