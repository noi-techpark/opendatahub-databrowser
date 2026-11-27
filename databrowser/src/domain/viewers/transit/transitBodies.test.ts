// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { transitGraphUrl } from '@/config/utils';
import { catalogDistributionUrl } from '@/domain/catalog/catalogApi';
import { router } from '@/routes';
import {
  closePage,
  headerControls,
  headerButton,
  openPage,
  settle,
  text,
} from '../../../pages/__fixtures__/catalogPages';
import {
  http,
  type RecordedDistribution,
} from '../../../pages/__fixtures__/recordedHttp';
import InputSearch from '@/components/input/InputSearch.vue';
import { recorded, transit } from './__fixtures__/transitGraphHttp';
import type { DeparturesLens, Entity, EntityPage, SearchResult } from './api/types';

// The transit bodies mounted through the real routes, the catalog recorded
// and the transit graph answered from the golden responses of its own tests

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } =
    await import('../../../pages/__fixtures__/recordedHttp');
  const { transitAdapter } = await import('./__fixtures__/transitGraphHttp');
  actual.default.defaults.adapter = transitAdapter(
    recordedAdapter(actual.AxiosError),
    actual.AxiosError
  );
  return actual;
});

vi.mock('@/domain/auth/keycloak', () => ({
  keycloak: { createAccountUrl: () => '' },
}));

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

vi.setConfig({ testTimeout: 20000 });

const distribution = (id: string, name: string): RecordedDistribution =>
  ({
    id,
    datasetId: 'sta-public-transport',
    detail: { en: { title: id } },
    hasLanguage: ['en'],
    standard: { name, version: '1.0' },
    mediaType: 'application/zip',
    nature: 'static',
    lifecycle: 'supported',
    accessURL: `https://example.org/${id}.zip`,
    providers: [],
  }) as RecordedDistribution;

const gtfs = 'sta-public-transport.gtfs-static';
const netex = 'sta-public-transport.netex';
const page = `/catalog/distributions/${gtfs}`;

const answer = (path: string, fixture: string) =>
  (transit.answers[`/${gtfs}${path}`] = recorded(fixture));

// A recorded entity under another key, held in its key column too
const entityOf = (type: string, id: string, base: string, key: string) => {
  const entity = recorded<Entity>(base);
  return { ...entity, type, id, row: { ...entity.row, _id: id, [key]: id } };
};

// An entity with no references and no referrers unless a test answers them
const answerEntity = (type: string, id: string, entity: Entity) => {
  const path = `/${gtfs}/${type}/${id}`;
  transit.answers[path] = entity;
  transit.answers[`${path}/refs`] = { version: entity.version, refs: [] };
  transit.answers[`${path}/referrers`] = {
    version: entity.version,
    referrers: [],
  };
};

const rows = (w: Awaited<ReturnType<typeof openPage>>) =>
  w.findAll('[data-test="transit-list"] tbody tr');

const query = () => router.currentRoute.value.query;

const lists = () => transit.served.filter((url) => !url.includes('/search'));

beforeEach(() => {
  http.reset();
  transit.reset();
  http.distributions = [
    ...http.distributions,
    distribution(gtfs, 'gtfs'),
    distribution(netex, 'netex'),
  ];
  http.answers['/v1/datasets/sta-public-transport'] = {
    id: 'sta-public-transport',
    detail: { en: { title: 'STA public transport' } },
    hasLanguage: ['en'],
    tags: [],
    categories: ['mobility'],
  };
  answer('', 'graph');
  localStorage.clear();
});

afterEach(() => closePage());

describe('the list of an archive', () => {
  it('has a tab per type of the archive, with its count', async () => {
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    expect(text(w, '[data-test="transit-type-tabs"] a')).toEqual([
      'Agency 1',
      'Stops 168',
      'Routes 6',
      'Trips 30',
      'Stop times 827',
      'Calendar 16',
      'Calendar dates 148',
      'Frequencies 1',
      'Shapes 19',
      'Translations 0',
      'operator_notes.txt 2',
    ]);
    expect(
      w.find('[data-test="transit-tab-routes"]').attributes('aria-current')
    ).toBe('page');
    expect(w.find('[data-test="transit-type-tabs"]').text()).toContain(
      'untyped'
    );
  });

  it('opens on the first type when the address names none', async () => {
    const w = await openPage(page);
    await settle(() => transit.served.length > 1);
    expect(lists()).toEqual([`/${gtfs}`, `/${gtfs}/agency?limit=25`]);
    expect(
      w.find('[data-test="transit-tab-agency"]').attributes('aria-current')
    ).toBe('page');
  });

  it('shows a page with the exact count of matches', async () => {
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    expect(rows(w)).toHaveLength(3);
    expect(text(w, 'tbody tr td:nth-child(3)')).toEqual(['110', '111', '111']);
    expect(w.find('[data-test="dataset-table-range"]').exists()).toBe(false);
    expect(w.text().replace(/\s+/g, ' ')).toContain('1 - 3 out of 6');
  });

  it('reaches the next page by its cursor', async () => {
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    await w.find('[data-test="dataset-table-next-page"]').trigger('click');
    await settle(() => query().cursor != null);
    expect(query()).toMatchObject({
      tab: 'routes',
      cursor: 'eyJrIjpbIjEtMTExLTI2YS04Il19',
      p: '2',
    });
    await settle(() => lists().length > 2);
    expect(lists().at(-1)).toBe(
      `/${gtfs}/routes?limit=25&cursor=eyJrIjpbIjEtMTExLTI2YS04Il19`
    );
  });

  it('pages back by the previous cursor, and to the first page without one', async () => {
    transit.answers[`/${gtfs}/routes`] = {
      ...recorded<EntityPage>('routes'),
      prev: 'cHJldg',
      next: undefined,
    };
    const w = await openPage(`${page}?tab=routes&cursor=bmV4dA&p=3`);
    await settle(() => rows(w).length > 0);
    await w.find('[data-test="dataset-table-previous-page"]').trigger('click');
    await settle(() => query().p === '2');
    expect(query().cursor).toBe('cHJldg');
    await settle(() => lists().at(-1)!.includes('cursor=cHJldg'));
    await settle(
      () =>
        w
          .find('[data-test="dataset-table-previous-page"]')
          .attributes('disabled') == null
    );
    await w.find('[data-test="dataset-table-previous-page"]').trigger('click');
    await settle(() => query().p == null);
    expect(query().cursor).toBeUndefined();
    await settle(() => lists().at(-1) === `/${gtfs}/routes?limit=25`);
  });

  it('shows the problem of a request the service refuses', async () => {
    transit.failures[`/${gtfs}/routes`] = 400;
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => w.find('[data-test="transit-failed"]').exists());
    expect(w.find('[data-test="transit-failed"]').text()).toContain(
      'problem 400'
    );
  });

  it('keeps a filter on the line of a file without a key', async () => {
    transit.held = [`/${gtfs}/translations`];
    await openPage(`${page}?tab=translations&f=_row.gt.1`);
    await settle(() => lists().length > 1);
    expect(lists().at(-1)).toBe(
      `/${gtfs}/translations?limit=25&filter=_row.gt.1`
    );
  });

  it('sends the filters and the sort of the address, and shows each filter as a chip', async () => {
    answer('/stop_times', 'stop-times-filtered');
    const w = await openPage(
      `${page}?tab=stop_times&f=pickup_type.eq.1&sort=-arrival_time&size=2`
    );
    await settle(() => rows(w).length > 0);
    expect(lists().at(-1)).toBe(
      `/${gtfs}/stop_times?limit=2&filter=pickup_type.eq.1&sort=-arrival_time`
    );
    expect(text(w, '[data-test="filter-chips"] li')).toEqual([
      'pickup_type = None (1)',
    ]);
    expect(w.text().replace(/\s+/g, ' ')).toContain('1 - 2 out of 12');
  });

  it('leaves out a filter and a sort of a column the type cannot filter', async () => {
    answer('/routes', 'routes');
    const w = await openPage(
      `${page}?tab=routes&f=route_desc.eq.x&sort=route_desc`
    );
    await settle(() => rows(w).length > 0);
    expect(lists().at(-1)).toBe(`/${gtfs}/routes?limit=25`);
  });

  it('says a count is the estimate of the service', async () => {
    transit.answers[`/${gtfs}/routes`] = {
      ...recorded<EntityPage>('routes'),
      matched: 61292,
      estimated: true,
    };
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    expect(w.text().replace(/\s+/g, ' ')).toContain('1 - 3 out of about 61,292');
  });

  it('says that no entity matches the filters', async () => {
    answer('/shapes', 'shapes');
    const w = await openPage(`${page}?tab=shapes&f=point_count.lt.20`);
    await settle(() => w.find('[data-test="transit-empty"]').exists());
    expect(w.find('[data-test="transit-empty"]').text()).toBe(
      'No Shapes match the search and the filters.'
    );
  });

  it('opens the filters panel from the header', async () => {
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    expect(w.find('[data-test="transit-filters"]').exists()).toBe(false);
    await headerButton(w, 'Filters')!.trigger('click');
    expect(w.find('[data-test="transit-filters"]').exists()).toBe(true);
  });

  it('shows the enum label in a filter chip', async () => {
    answer('/trips', 'routes');
    const w = await openPage(`${page}?tab=trips&f=direction_id.eq.1`);
    await settle(() => rows(w).length > 0);
    expect(text(w, '[data-test="filter-chips"] li')).toEqual([
      'direction_id = Inbound (1)',
    ]);
  });

  it('binds the header search and filters once the graph is read', async () => {
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    expect(headerControls(w)).toMatchObject({
      search: 'enabled',
      filters: 'enabled',
      view: false,
      export: false,
    });
  });
});

describe('a search across the types', () => {
  const typeSearch = async (
    w: Awaited<ReturnType<typeof openPage>>,
    q: string
  ) => {
    await settle(() => w.findComponent(InputSearch).exists());
    w.findComponent(InputSearch).vm.$emit('search', q);
  };

  it('counts the hits of every type and moves a search just typed to the first type with hits', async () => {
    answer('/search', 'search');
    answer('/routes', 'routes');
    answer('/stops', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    await typeSearch(w, 'bolzano');
    await settle(() => query().tab === 'stops');
    expect(query().q).toBe('bolzano');
    await settle(() => lists().some((url) => url.includes('/stops?')));
    expect(lists().at(-1)).toBe(`/${gtfs}/stops?limit=25&q=bolzano`);
    expect(text(w, '[data-test="transit-type-tabs"] a').slice(0, 4)).toEqual([
      'Agency 0',
      'Stops 59',
      'Routes 0',
      'Trips 6',
    ]);
    expect(w.find('[data-test="transit-tab-routes"]').classes()).toContain(
      'opacity-50'
    );
    expect(text(w, '[data-test="filter-chips"] li')).toEqual([
      'name contains “bolzano”',
    ]);
  });

  it('keeps the tab a shared link names', async () => {
    answer('/search', 'search');
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes&q=bolzano`);
    await settle(() =>
      w.find('[data-test="transit-tab-routes"]').text().endsWith(' 0')
    );
    await settle(() => lists().some((url) => url.includes('/routes?')));
    expect(query().tab).toBe('routes');
  });

  it('stays on a tab whose count is an estimate', async () => {
    transit.answers[`/${gtfs}/search`] = {
      ...recorded<SearchResult>('search'),
      estimated: ['routes'],
    };
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    await typeSearch(w, 'bolzano');
    await settle(() =>
      w.find('[data-test="transit-tab-routes"]').text().includes('about')
    );
    expect(query().tab).toBe('routes');
  });

  it('marks a count the service estimated', async () => {
    transit.answers[`/${gtfs}/search`] = {
      ...recorded<SearchResult>('search'),
      estimated: ['stops'],
    };
    answer('/stops', 'routes');
    const w = await openPage(`${page}?tab=stops&q=bolzano`);
    await settle(() => w.find('[data-test="transit-tab-stops"]').exists());
    await settle(() =>
      w.find('[data-test="transit-tab-stops"]').text().includes('about')
    );
    expect(w.find('[data-test="transit-tab-stops"]').text()).toBe(
      'Stops about 59'
    );
  });

  it('lists nothing while a search is too short', async () => {
    const w = await openPage(`${page}?tab=stops&q=bz%20st`);
    await settle(() => w.find('[data-test="transit-search-short"]').exists());
    expect(w.find('[data-test="transit-search-short"]').text()).toBe(
      'A name search needs a word of at least 3 characters.'
    );
    expect(transit.served).toEqual([`/${gtfs}`]);
  });

  it('lists nothing on a type without names to search', async () => {
    transit.answers[`/${gtfs}/search`] = {
      ...recorded<SearchResult>('search'),
      counts: { stops: 0, trips: 0 },
    };
    const w = await openPage(`${page}?tab=calendar&q=nowhere`);
    await settle(() => w.find('[data-test="transit-search-unnamed"]').exists());
    expect(lists().some((url) => url.includes('/calendar'))).toBe(false);
    expect(query().tab).toBe('calendar');
  });
});

describe('a reference with several target types', () => {
  const trip = recorded<Entity>('trip');
  const tripsPage = {
    version: trip.version,
    type: 'trips',
    items: [trip.row],
    matched: 1,
    estimated: false,
  };
  const serviceLink = (w: Awaited<ReturnType<typeof openPage>>) =>
    w
      .findAll('[data-test="transit-list"] tbody tr a')
      .find((a) => a.text() === 'T0#20');

  it('links to the type the service resolves it to', async () => {
    transit.answers[`/${gtfs}/trips`] = tripsPage;
    answer(`/trips/${trip.id}/refs`, 'trip-refs');
    const w = await openPage(`${page}?tab=trips`);
    await settle(() => serviceLink(w) != null);
    expect(transit.served).toContain(`/${gtfs}/trips/${trip.id}/refs`);
    expect(serviceLink(w)!.attributes('href')).toBe(
      `${page}/records/calendar:T0%2320`
    );
  });

  it('opens the calendar dates of a service as their tab filtered to it', async () => {
    transit.answers[`/${gtfs}/trips`] = tripsPage;
    transit.answers[`/${gtfs}/trips/${trip.id}/refs`] = {
      version: trip.version,
      refs: [{ column: 'service_id', id: 'T0#20', type: 'calendar_dates' }],
    };
    const w = await openPage(`${page}?tab=trips`);
    await settle(() => serviceLink(w) != null);
    expect(decodeURIComponent(serviceLink(w)!.attributes('href')!)).toBe(
      `${page}?tab=calendar_dates&f=service_id.eq.T0#20`
    );
  });

  it('resolves at most 25 values of a page', async () => {
    transit.answers[`/${gtfs}/trips`] = {
      ...tripsPage,
      items: Array.from({ length: 30 }, (_, i) => ({
        ...trip.row,
        _id: `t${i}`,
        trip_id: `t${i}`,
        service_id: `S${i}`,
      })),
      matched: 30,
    };
    const w = await openPage(`${page}?tab=trips`);
    await settle(() => rows(w).length === 30);
    await settle(() => transit.served.some((url) => url.endsWith('/refs')));
    expect(transit.served.filter((url) => url.endsWith('/refs'))).toHaveLength(
      25
    );
  });

  it('stays text when the service cannot resolve it', async () => {
    transit.answers[`/${gtfs}/trips`] = tripsPage;
    const w = await openPage(`${page}?tab=trips`);
    await settle(() =>
      transit.served.includes(`/${gtfs}/trips/${trip.id}/refs`)
    );
    await settle(() => rows(w).length > 0);
    expect(serviceLink(w)).toBeUndefined();
    expect(w.find('[data-test="transit-list"] tbody').text()).toContain(
      'T0#20'
    );
  });
});

describe('the states of the graph', () => {
  it('says a distribution has no graph yet', async () => {
    transit.failures[`/${gtfs}`] = 404;
    const w = await openPage(page);
    await settle(() => w.find('[data-test="transit-no-graph"]').exists());
    expect(w.find('[data-test="transit-no-graph"] h2').text()).toBe(
      'This distribution has no graph yet'
    );
    expect(w.find('[data-test="transit-no-graph"] a').attributes('href')).toBe(
      catalogDistributionUrl(gtfs)
    );
  });

  it.each([
    ['busy', 503],
    ['unreachable', 0],
  ])('says the service is unavailable when it is %s', async (_, status) => {
    transit.failures[`/${gtfs}`] = status;
    const w = await openPage(page);
    await settle(() => w.find('[data-test="transit-unavailable"]').exists());
    expect(w.text()).toContain('The transit graph is unavailable right now');
    delete transit.failures[`/${gtfs}`];
    await w.find('[data-test="transit-retry"]').trigger('click');
    await settle(() => w.find('[data-test="transit-type-tabs"]').exists());
  });

  it('shows a skeleton while the graph loads', async () => {
    transit.held = [`/${gtfs}`];
    const w = await openPage(page);
    await settle(() => w.find('[data-test="transit-loading"]').exists());
    expect(w.find('[data-test="transit-loading"]').attributes('role')).toBe(
      'status'
    );
  });
});

describe('an entity', () => {
  const record = (type: string, id: string, hash = '', search = '') =>
    `${page}/records/${encodeURIComponent(`${type}:${id}`)}${search}${hash}`;

  const trip = '1025.T0.1-110-26a-1.3.H';

  it('shows its typed values in Main, its references apart', async () => {
    answerEntity('trips', trip, recorded('trip'));
    const w = await openPage(record('trips', trip));
    await settle(() =>
      w.find('[data-test="subcategory-item-trip_headsign"]').exists()
    );
    expect(
      w.find('[data-test="subcategory-item-trip_headsign"]').text()
    ).toContain('Bronzolo Raif');
    expect(w.find('[data-test="subcategory-item-route_id"]').exists()).toBe(
      false
    );
    expect(w.find('[data-test="record-back"]').text()).toBe('Trips');
  });

  it('links a reference to its target in the app, named', async () => {
    answerEntity('trips', trip, recorded('trip'));
    answer(`/trips/${trip}/refs`, 'trip-refs');
    const w = await openPage(record('trips', trip, '#references'));
    await settle(() =>
      w.find('[data-test="subcategory-item-route_id"]').exists()
    );
    const box = w.find('[data-test="subcategory-item-route_id"]');
    expect(box.text()).toContain('This field references: 110');
    expect(box.find('a').attributes('href')).toBe(
      `${page}/records/routes:1-110-26a-1`
    );
  });

  it('opens its referrers as their tab filtered to it', async () => {
    answerEntity('routes', '1-110-26a-1', recorded('route'));
    answer('/routes/1-110-26a-1/referrers', 'route-referrers');
    const w = await openPage(record('routes', '1-110-26a-1', '#referenced-by'));
    await settle(() =>
      w.find('[data-test="subcategory-item-trips-by-route_id"]').exists()
    );
    const link = w.find('[data-test="subcategory-item-trips-by-route_id"] a');
    expect(link.text()).toBe('5 Trips');
    expect(decodeURIComponent(link.attributes('href')!)).toBe(
      `${page}?tab=trips&f=route_id.eq.1-110-26a-1`
    );
  });

  it('finds the type of a bare key, as a feature of the map names it', async () => {
    const id = 'Parentit:22021:468';
    answer('/search', 'search');
    answerEntity('stops', id, entityOf('stops', id, 'stop', 'stop_id'));
    await openPage(`${page}/records/${encodeURIComponent(id)}#main`);
    await settle(
      () => router.currentRoute.value.params.recordId === `stops:${id}`
    );
    expect(transit.served).toContain(`/${gtfs}/search?q=${id}&limit=50`);
    expect(router.currentRoute.value.hash).toBe('#main');
  });

  it('finds the type of a bare key again from the cache when it remounts', async () => {
    const id = 'Parentit:22021:468';
    answer('/search', 'search');
    answerEntity('stops', id, entityOf('stops', id, 'stop', 'stop_id'));
    await openPage(`${page}/records/${encodeURIComponent(id)}`);
    await settle(
      () => router.currentRoute.value.params.recordId === `stops:${id}`
    );
    await router.push(page);
    transit.held = [`/${gtfs}/search`];
    await router.push(`${page}/records/${encodeURIComponent(id)}`);
    await settle(
      () => router.currentRoute.value.params.recordId === `stops:${id}`
    );
  });

  it('says no entity of the version has a bare key', async () => {
    transit.answers[`/${gtfs}/search`] = {
      ...recorded<SearchResult>('search'),
      hits: [],
    };
    const w = await openPage(`${page}/records/nowhere`);
    await settle(() => w.find('[data-test="transit-record-missing"]').exists());
    expect(w.find('[data-test="transit-record-missing"] h2').text()).toBe(
      'No entity nowhere in version 2026-11-27T00:06:12Z'
    );
  });

  it('says an entity is not in the version served', async () => {
    const w = await openPage(record('trips', 'gone'));
    await settle(() => w.find('[data-test="transit-record-missing"]').exists());
    expect(w.find('[data-test="transit-record-missing"] h2').text()).toBe(
      'No Trips gone in version 2026-11-27T00:06:12Z'
    );
  });

  it('shows the answer of the service in the raw view', async () => {
    answerEntity('trips', trip, recorded('trip'));
    const w = await openPage(record('trips', trip, '', '?raw=1'));
    await settle(() => w.find('[data-test="transit-raw"] pre').exists());
    expect(w.find('[data-test="transit-raw"] code').text()).toBe(
      `GET ${transitGraphUrl}/${gtfs}/trips/${encodeURIComponent(trip)}`
    );
    expect(w.find('[data-test="transit-raw"] pre').text()).toContain(
      '"trip_headsign": "Bronzolo Raif"'
    );
  });

  it('shows the XML of a NeTEx kind no layer types', async () => {
    const id = 'it:apb:TopographicPlace:068fbe84-501f-4a46-8ff0-40ffc6c8c76e:';
    const path = `/${netex}/topographic_place/${id}`;
    transit.answers[`/${netex}`] = recorded('netex-graph');
    transit.answers[path] = recorded('netex-topographic-place');
    transit.answers[`${path}/refs`] = { version: 'v', refs: [] };
    transit.answers[`${path}/referrers`] = { version: 'v', referrers: [] };
    const w = await openPage(
      `/catalog/distributions/${netex}/records/${encodeURIComponent(`topographic_place:${id}`)}#xml`
    );
    await settle(() => w.find('[data-test="subcategory-item-xml"]').exists());
    expect(w.find('[data-test="subcategory-item-xml"]').text()).toContain(
      '<TopographicPlaceType>town</TopographicPlaceType>'
    );
  });
});

describe('the lenses', () => {
  const stop = 'it:22021:2706:0:2319';
  const lensPage = (type: string, id: string, hash: string, search = '') =>
    `${page}/records/${encodeURIComponent(`${type}:${id}`)}${search}${hash}`;
  const departureRows = (w: Awaited<ReturnType<typeof openPage>>) =>
    w.findAll('[data-test="transit-departures"] tbody tr');

  it('distinguishes station platforms by code, name, then ID', async () => {
    const id = 'station';
    const base = recorded<DeparturesLens>('departures');
    const departure = base.departures[0];
    transit.answers[`/${gtfs}/stops/${id}/departures`] = {
      ...base, stop: id, stops: [id, 'p1', 'p2', 'p3'],
      departures: [
        { ...departure, stopId: 'p1', stopName: 'Station' },
        { ...departure, stopId: 'p2', stopName: 'East' },
        { ...departure, stopId: 'p3', stopName: 'Station' },
      ],
    };
    for (const [key, name, code] of [
      [id, 'Station', null], ['p1', 'Station', 'A'],
      ['p2', 'East', null], ['p3', 'Station', null],
    ]) {
      const entity = entityOf('stops', key!, 'stop', 'stop_id');
      answerEntity('stops', key!, { ...entity, row: { ...entity.row, stop_name: name, platform_code: code } });
    }
    const w = await openPage(lensPage('stops', id, '#departures', '?date=2026-12-01'));
    await settle(() => text(w, '[data-test="transit-departures"] tbody tr td:nth-child(4)').includes('A'));
    expect(text(w, '[data-test="transit-departures"] tbody tr td:nth-child(4)')).toEqual(['A', 'East', 'p3']);
  });

  it('lists the departures of a stop on the day of the address', async () => {
    answerEntity('stops', stop, recorded('stop'));
    answer(`/stops/${stop}/departures`, 'departures');
    const w = await openPage(
      lensPage('stops', stop, '#departures', '?date=2026-12-01')
    );
    await settle(() => departureRows(w).length > 0);
    expect(transit.served).toContain(
      `/${gtfs}/stops/${stop}/departures?date=2026-12-01`
    );
    expect(text(w, '[data-test="transit-departures"] thead th')).toEqual([
      'Time',
      'Route',
      'Headsign',
      'Trip',
    ]);
    expect(
      text(w, '[data-test="transit-departures"] tbody tr td:nth-child(4)')[0]
    ).toBe('128.T0.1-111-26a-8.19.R run from 06:00');
    expect(w.find('[data-test="transit-departures-rules"]').text()).toContain(
      'Not departures: 6 at the last stop of their trip, 0 without pickup (pickup_type 1)'
    );
  });

  it('shows a departure past 24:00 on its calendar day', async () => {
    const id = 'it:22021:2111:0:5057';
    answerEntity('stops', id, entityOf('stops', id, 'stop', 'stop_id'));
    answer(`/stops/${id}/departures`, 'departures-after-midnight');
    const w = await openPage(
      lensPage('stops', id, '#departures', '?date=2026-03-31')
    );
    await settle(() => departureRows(w).length > 0);
    expect(
      text(w, '[data-test="transit-departures"] tbody tr td:nth-child(1)')
    ).toEqual(['11:09', '16:20', '00:00 +1 d · 24:00']);
  });

  it('says when a station has no departure that day, and why', async () => {
    const id = 'Parentit:22021:468';
    answerEntity('stops', id, entityOf('stops', id, 'stop', 'stop_id'));
    answer(`/stops/${id}/departures`, 'departures-station');
    const w = await openPage(
      lensPage('stops', id, '#departures', '?date=2026-12-01')
    );
    await settle(() =>
      w.find('[data-test="transit-departures-none"]').exists()
    );
    expect(w.find('[data-test="transit-departures"]').text()).toContain(
      'the station and its 2 platforms'
    );
    expect(w.find('[data-test="transit-departures-rules"]').text()).toContain(
      '5 stop times belong to trips not running this day'
    );
  });

  it('writes today in the agency timezone into the address', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // Still 30 November in UTC and most of the Americas, 1 December in Rome
    vi.setSystemTime(new Date('2026-11-30T23:30:00Z'));
    transit.answers[`/${gtfs}/agency`] = {
      version: '2026-11-27T00:06:12Z',
      type: 'agency',
      items: [{ _id: '1', agency_id: '1', agency_timezone: 'Europe/Rome' }],
      matched: 1,
      estimated: false,
    };
    answerEntity('stops', stop, recorded('stop'));
    answer(`/stops/${stop}/departures`, 'departures');
    await openPage(lensPage('stops', stop, '#departures'));
    await settle(() => query().date != null);
    expect(query().date).toBe('2026-12-01');
    expect(transit.served).toContain(`/${gtfs}/agency?limit=1`);
    vi.useRealTimers();
  });

  it('shows the stop sequence of a trip and the frequencies that repeat it', async () => {
    const id = '128.T0.1-111-26a-8.19.R';
    answerEntity('trips', id, entityOf('trips', id, 'trip', 'trip_id'));
    answer(`/trips/${id}/stop-sequence`, 'stop-sequence-frequency');
    const w = await openPage(lensPage('trips', id, '#stop-sequence'));
    await settle(() => w.find('[data-test="transit-frequencies"]').exists());
    expect(w.find('[data-test="transit-frequencies"]').text()).toBe(
      'Repeats every 20 min from 06:00 until 07:00'
    );
    expect(
      text(w, '[data-test="transit-stop-sequence"] tbody tr td:nth-child(2)')[0]
    ).toBe('Laives Z.I., Capolinea it:22021:2706:0:2319');
  });

  it('shows a stop time past 24:00 with its clock time', async () => {
    const id = '1025.T0.1-110-26a-1.3.H';
    answerEntity('trips', id, recorded('trip'));
    answer(`/trips/${id}/stop-sequence`, 'stop-sequence-after-midnight');
    const w = await openPage(lensPage('trips', id, '#stop-sequence'));
    await settle(() =>
      w.find('[data-test="transit-stop-sequence"] tbody tr').exists()
    );
    expect(
      text(
        w,
        '[data-test="transit-stop-sequence"] tbody tr td:nth-child(3)'
      ).some((cell) => /^2\d:\d\d \d\d:\d\d \+1 d$/.test(cell))
    ).toBe(true);
  });

  it('draws the service dates of a service as months', async () => {
    const id = 'T0+w4#2';
    answerEntity('calendar', id, {
      version: '2026-11-27T00:06:12Z',
      type: 'calendar',
      id,
      row: { _id: id, service_id: id, thursday: '1' },
    });
    answer(`/calendar/${id}/dates`, 'service-dates');
    const w = await openPage(lensPage('calendar', id, '#dates'));
    await settle(() => w.find('[data-test="transit-service-month"]').exists());
    expect(w.find('[data-test="transit-service-summary"]').text()).toBe(
      '22 dates · Thu from 2025-12-14 to 2026-06-03 · 2 removed, 0 added by calendar dates'
    );
    expect(w.findAll('[data-test="transit-service-month"]')).toHaveLength(6);
    expect(w.find('[data-state="removed"]').text()).toContain(
      '2025-12-25: removed by calendar dates'
    );
  });
});
