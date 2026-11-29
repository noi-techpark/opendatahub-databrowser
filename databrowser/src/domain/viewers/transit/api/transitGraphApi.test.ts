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

  it('sends the filters as one where with sort, search and cursor', async () => {
    transit.answers[`/${d}/stop_times`] = recorded<EntityPage>(
      'stop-times-filtered'
    );
    const page = await transitGraphApi.list(d, 'stop_times', {
      filters: [
        { column: 'pickup_type', operator: 'eq', value: '1' },
        { column: 'arrival_time', operator: 'gteq', value: '07:00:00' },
      ],
      sort: '-arrival_time',
      q: 'walther',
      cursor: 'eyJrIjpbXX0',
      limit: 2,
    });
    expect(transit.served).toEqual([
      `/${d}/stop_times?limit=2&where=pickup_type.eq.1,arrival_time.gteq.07:00:00&sort=-arrival_time&q=walther&cursor=eyJrIjpbXX0`,
    ]);
    expect([page.matched, page.estimated, page.items.length]).toEqual([
      12,
      false,
      2,
    ]);
  });

  it('quotes a value holding a comma, so it stays one condition', async () => {
    await Promise.allSettled([
      transitGraphApi.list(d, 'stops', {
        filters: [
          {
            column: 'stop_name',
            operator: 'eq',
            value: 'Bolzano, Piazza Walther (Stazione)',
          },
          { column: 'stop_code', operator: 'eq.null', value: '' },
        ],
        limit: 25,
      }),
    ]);
    expect(transit.served).toEqual([
      `/${d}/stops?limit=25&where=stop_name.eq."Bolzano,+Piazza+Walther+(Stazione)",stop_code.eq.null`,
    ]);
  });

  it('encodes an entity key as one path segment', async () => {
    await Promise.allSettled([
      transitGraphApi.entity(d, 'stop_times', '1.T0.1-111-26a-8.9.R~1'),
      transitGraphApi.lens(d, 'calendar', 'T0+w4#2', 'dates'),
    ]);
    expect(transit.served).toEqual([
      `/${d}/stop_times/1.T0.1-111-26a-8.9.R~1`,
      `/${d}/calendar/T0+w4#2/lenses/dates`,
    ]);
  });

  it('reads references, referrers and the lenses below the entity', async () => {
    await Promise.allSettled([
      transitGraphApi.refs(d, 'trips', 'T1'),
      transitGraphApi.referrers(d, 'routes', 'R1'),
      transitGraphApi.lens(d, 'stops', 'S1', 'departures', {
        date: '2026-12-01',
      }),
      transitGraphApi.lens(d, 'trips', 'T1', 'stop-sequence'),
      transitGraphApi.lens(d, 'service_journey', 'SJ:1', 'passing-times'),
      transitGraphApi.search(d, 'bolzano stazione', 5),
    ]);
    expect(transit.served).toEqual([
      `/${d}/trips/T1/refs`,
      `/${d}/routes/R1/referrers`,
      `/${d}/stops/S1/lenses/departures?date=2026-12-01`,
      `/${d}/trips/T1/lenses/stop-sequence`,
      `/${d}/service_journey/SJ:1/lenses/passing-times`,
      `/${d}/search?q=bolzano+stazione&limit=5`,
    ]);
  });

  it.each([
    ['stops', 'departures', 'departures'],
    ['trips', 'stop-sequence', 'stop-sequence-frequency'],
    ['calendar', 'dates', 'service-dates'],
    ['service_journey', 'passing-times', 'netex-passing-times'],
  ] as const)(
    'answers the %s lens %s with its recorded document',
    async (type, lens, golden) => {
      transit.answers[`/${d}/${type}/X/lenses/${lens}`] = recorded(golden);
      const answer = await transitGraphApi.lens(d, type, 'X', lens, {
        date: '2026-12-01',
      });
      expect(answer.lens).toBe(lens);
    }
  );

  it('refuses an answer of another lens', async () => {
    transit.answers[`/${d}/trips/T1/lenses/stop-sequence`] =
      recorded('service-dates');
    await expect(
      transitGraphApi.lens(d, 'trips', 'T1', 'stop-sequence')
    ).rejects.toMatchObject({
      constructor: TransitGraphError,
      failure: 'failed',
    });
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
