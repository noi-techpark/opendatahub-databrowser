// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recorded, transit } from '../__fixtures__/transitGraphHttp';
import { transitGraphApi, TransitGraphError } from './transitGraphApi';
import type { EntityPage } from './types';

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { transitAdapter } = await import('../__fixtures__/transitGraphHttp');
  actual.default.defaults.adapter = transitAdapter(async () => {
    throw new Error('only the transit graph is answered');
  }, actual.AxiosError);
  return actual;
});

const d = 'sta-public-transport.gtfs-static';

beforeEach(() => transit.reset());

describe('the transit-graph client', () => {
  it('reads the composed descriptor of the current version', async () => {
    transit.answers[`/${d}`] = recorded('graph');
    const graph = await transitGraphApi.graph(d);
    expect(transit.served).toEqual([`/${d}`]);
    expect(graph.version).toBe('2026-11-27T00:06:12Z');
    expect(graph.types.find((t) => t.name === 'stops')?.lenses).toEqual([
      {
        layer: 'gtfs',
        name: 'departures',
        parameters: ['date'],
        title: 'Departures',
      },
    ]);
  });

  it('sends every filter as its own parameter with sort, search and cursor', async () => {
    transit.answers[`/${d}/stop_times`] = recorded<EntityPage>(
      'stop-times-filtered'
    );
    const page = await transitGraphApi.list(d, 'stop_times', {
      filters: [
        { column: 'pickup_type', operator: 'eq', value: '1' },
        { column: 'arrival_time', operator: 'gte', value: '07:00:00' },
      ],
      sort: '-arrival_time',
      q: 'walther',
      cursor: 'eyJrIjpbXX0',
      limit: 2,
    });
    expect(transit.served).toEqual([
      `/${d}/stop_times?limit=2&filter=pickup_type.eq.1&filter=arrival_time.gte.07:00:00&sort=-arrival_time&q=walther&cursor=eyJrIjpbXX0`,
    ]);
    expect([page.matched, page.estimated, page.items.length]).toEqual([
      12,
      false,
      2,
    ]);
  });

  it('encodes an entity key as one path segment', async () => {
    await Promise.allSettled([
      transitGraphApi.entity(d, 'stop_times', '1.T0.1-111-26a-8.9.R~1'),
      transitGraphApi.serviceDates(d, 'calendar', 'T0+w4#2'),
    ]);
    expect(transit.served).toEqual([
      `/${d}/stop_times/1.T0.1-111-26a-8.9.R~1`,
      `/${d}/calendar/T0+w4#2/dates`,
    ]);
  });

  it('reads references, referrers and the lenses below the entity', async () => {
    await Promise.allSettled([
      transitGraphApi.refs(d, 'trips', 'T1'),
      transitGraphApi.referrers(d, 'routes', 'R1'),
      transitGraphApi.departures(d, 'stops', 'S1', '2026-12-01'),
      transitGraphApi.stopSequence(d, 'trips', 'T1'),
      transitGraphApi.search(d, 'bolzano stazione', 5),
    ]);
    expect(transit.served).toEqual([
      `/${d}/trips/T1/refs`,
      `/${d}/routes/R1/referrers`,
      `/${d}/stops/S1/departures?date=2026-12-01`,
      `/${d}/trips/T1/stop-sequence`,
      `/${d}/search?q=bolzano+stazione&limit=5`,
    ]);
  });

  it.each([
    [404, 'not-found'],
    [503, 'unavailable'],
    [0, 'unavailable'],
    [400, 'failed'],
  ])('reads an answer of status %i as %s', async (status, failure) => {
    transit.failures[`/${d}`] = status;
    await expect(transitGraphApi.graph(d)).rejects.toMatchObject({
      constructor: TransitGraphError,
      failure,
    });
  });

  it('keeps the detail of a problem document as the message', async () => {
    transit.failures[`/${d}/stops`] = 400;
    await expect(
      transitGraphApi.list(d, 'stops', { filters: [], limit: 25 })
    ).rejects.toThrow('problem 400');
  });
});
