// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it } from 'vitest';
import { withBearer, type BearerSource } from './bearer';

const MOBILITY = 'https://mobility.api.opendatahub.com';

interface Sent {
  url?: string;
  authorization?: string;
}

// An adapter in place of the network: it records each request and answers
// 401 to the tokens the API refuses
const transport = (refused: Set<string | undefined>) => {
  const sent: Sent[] = [];
  const adapter = async (config: InternalAxiosRequestConfig) => {
    const authorization = config.headers.get('Authorization') as
      string | undefined;
    sent.push({ url: config.url, authorization });
    const response = {
      data: {},
      status: refused.has(authorization) ? 401 : 200,
      statusText: '',
      headers: {},
      config,
    };
    if (response.status === 401) {
      throw new AxiosError('refused', '401', config, undefined, response);
    }
    return response;
  };
  return { sent, adapter };
};

const sourceOf = (tokens: (string | null)[], renewed: (string | null)[]) => {
  const calls = { token: 0, renewed: 0 };
  const source: BearerSource = {
    token: async () => tokens[calls.token++] ?? null,
    renewed: async () => renewed[calls.renewed++] ?? null,
  };
  return { source, calls };
};

describe('withBearer', () => {
  let refused: Set<string | undefined>;

  beforeEach(() => {
    refused = new Set();
  });

  const clientOf = (source: BearerSource) => {
    const { sent, adapter } = transport(refused);
    const client = withBearer(axios.create({ adapter }), [MOBILITY], source);
    return { client, sent };
  };

  it('adds the token of a signed-in person to a request of the timeseries API', async () => {
    const { client, sent } = clientOf(sourceOf(['t1'], []).source);
    await client.get(`${MOBILITY}/v2/flat/ParkingStation`);
    expect(sent).toEqual([
      {
        url: `${MOBILITY}/v2/flat/ParkingStation`,
        authorization: 'Bearer t1',
      },
    ]);
  });

  it('adds no token when nobody is signed in', async () => {
    const { client, sent } = clientOf(sourceOf([null], []).source);
    await client.get(`${MOBILITY}/v2/flat`);
    expect(sent[0].authorization).toBeUndefined();
  });

  it('never sends the token to another origin, nor asks for it', async () => {
    const { source, calls } = sourceOf(['t1'], []);
    const { client, sent } = clientOf(source);
    for (const url of [
      'https://tourism.api.opendatahub.com/v1/Accommodation',
      'https://mobility.api.opendatahub.com.example.org/v2/flat',
      'http://mobility.api.opendatahub.com/v2/flat',
      'https://catalog.opendatahub.com/v1/collections',
    ]) {
      await client.get(url);
    }
    expect(sent.map((s) => s.authorization)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(calls.token).toBe(0);
  });

  it('asks a refused request once more with a renewed token', async () => {
    refused.add('Bearer stale');
    const { client, sent } = clientOf(sourceOf(['stale'], ['fresh']).source);
    const response = await client.get(`${MOBILITY}/v2/flat`);
    expect(response.status).toBe(200);
    expect(sent.map((s) => s.authorization)).toEqual([
      'Bearer stale',
      'Bearer fresh',
    ]);
  });

  it('asks without a token when the renewal signed the person out', async () => {
    refused.add('Bearer stale');
    const { client, sent } = clientOf(sourceOf(['stale'], [null]).source);
    await client.get(`${MOBILITY}/v2/flat`);
    expect(sent.map((s) => s.authorization)).toEqual([
      'Bearer stale',
      undefined,
    ]);
  });

  it('gives up after one retry', async () => {
    refused.add('Bearer stale');
    refused.add('Bearer fresh');
    const { source, calls } = sourceOf(['stale'], ['fresh', 'other']);
    const { client, sent } = clientOf(source);
    const err = await client.get(`${MOBILITY}/v2/flat`).catch((e) => e);
    expect(axios.isAxiosError(err) && err.response?.status).toBe(401);
    expect(sent).toHaveLength(2);
    expect(calls.renewed).toBe(1);
  });

  it('does not ask again a refused request that carried no token', async () => {
    refused.add(undefined);
    const { source, calls } = sourceOf([null], ['fresh']);
    const { client, sent } = clientOf(source);
    await client.get(`${MOBILITY}/v2/flat`).catch(() => undefined);
    expect(sent).toHaveLength(1);
    expect(calls.renewed).toBe(0);
  });
});
