// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { querifyUrl } from '@/config/utils';
import { catalogDatasetUrl } from '@/domain/catalog/catalogApi';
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
  type RecordedCatalogDataset,
} from '../../../pages/__fixtures__/recordedHttp';
import { whenTourStepsPresent } from 'opendatahub-vue-design/tour-testing';
import InputSearch from '@/components/input/InputSearch.vue';
import { whatsNew } from '@/domain/tour/whatsNew';
import { recorded, transit } from './__fixtures__/querifyHttp';
import type {
  DeparturesLens,
  Entity,
  EntityPage,
  PassingTimesLens,
  ReferenceList,
  SearchResult,
} from './api/types';

// The transit bodies mounted through the real routes, the catalog recorded
// and public-transport-querify answered from the golden responses of its own tests

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } =
    await import('../../../pages/__fixtures__/recordedHttp');
  const { transitAdapter } = await import('./__fixtures__/querifyHttp');
  actual.default.defaults.adapter = transitAdapter(
    recordedAdapter(actual.AxiosError),
    actual.AxiosError
  );
  return actual;
});

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

vi.setConfig({ testTimeout: 20000 });

const catalogDataset = (id: string, name: string): RecordedCatalogDataset =>
  ({
    id,
    collectionId: 'sta-public-transport',
    detail: { en: { title: id } },
    hasLanguage: ['en'],
    standard: { name, version: '1.0' },
    mediaType: 'application/zip',
    nature: 'static',
    lifecycle: 'supported',
    accessURL: `https://example.org/${id}.zip`,
    providers: [],
  }) as RecordedCatalogDataset;

const gtfs = 'sta-public-transport.gtfs-static';
const netex = 'sta-public-transport.netex';
const page = `/catalog/datasets/${gtfs}`;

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
  http.catalogDatasets = [
    ...http.catalogDatasets,
    catalogDataset(gtfs, 'gtfs'),
    catalogDataset(netex, 'netex'),
  ];
  http.answers['/v1/collections/sta-public-transport'] = {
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
  it('has a tab per type that holds entities, with its count', async () => {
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
      'operator_notes.txt 2',
    ]);
    expect(
      w.find('[data-test="transit-tab-routes"]').attributes('aria-current')
    ).toBe('page');
    expect(w.find('[data-test="transit-type-tabs"]').text()).toContain(
      'untyped'
    );
  });

  it('jumps to a type typed into the list at the left of the tabs, keeping the tab in the address', async () => {
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    const jump = w.get<HTMLInputElement>(
      '[data-test="transit-type-jump"] input'
    );
    await jump.setValue('cal');
    await settle(() => w.findAll('[role="option"]').length > 0);
    const options = w.findAll('[role="option"]');
    expect(options).toHaveLength(2);
    expect(options[0].text()).toContain('Calendar');
    expect(options[1].text()).toContain('Calendar dates');
    await options[1].trigger('mousedown', { button: 0 });
    await settle(() => query().tab === 'calendar_dates');
    expect(query().tab).toBe('calendar_dates');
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
      `/${gtfs}/translations?limit=25&where=_row.gt.1`
    );
  });

  it('sends the filters and the sort of the address, and shows each filter as a chip', async () => {
    answer('/stop_times', 'stop-times-filtered');
    const w = await openPage(
      `${page}?tab=stop_times&f=pickup_type.eq.1&sort=-arrival_time&size=2`
    );
    await settle(() => rows(w).length > 0);
    expect(lists().at(-1)).toBe(
      `/${gtfs}/stop_times?limit=2&where=pickup_type.eq.1&sort=-arrival_time`
    );
    expect(text(w, '[data-test="filter-chips"] li')).toEqual([
      'Pickup type = None (1)',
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
    expect(w.text().replace(/\s+/g, ' ')).toContain(
      '1 - 3 out of about 61,292'
    );
  });

  it('says that no entity matches the filters', async () => {
    answer('/shapes', 'shapes');
    const w = await openPage(`${page}?tab=shapes&f=point_count.lt.20`);
    await settle(() => w.find('[data-test="transit-empty"]').exists());
    expect(w.find('[data-test="transit-empty"]').text()).toBe(
      'No Shapes match the search and the filters.'
    );
  });

  it("renders the targets of the What's new tour, the filters panel's behind its button", async () => {
    answer('/routes', 'routes');
    const w = await openPage(`${page}?tab=routes`);
    await settle(() => rows(w).length > 0);
    const steps = [
      'gtfs-routes-tab',
      'gtfs-filter-open',
      'gtfs-filter-add',
      'gtfs-filter-fill',
      'gtfs-stops-tab',
    ];
    const folded = await whenTourStepsPresent(whatsNew, steps);
    expect(folded.find((s) => s.step === 'gtfs-filter-fill')?.target).toBe(
      undefined
    );
    await headerButton(w, 'Filters')!.trigger('click');
    const open = await whenTourStepsPresent(whatsNew, steps);
    expect(
      open.filter((s) => s.target === undefined).map((s) => s.step)
    ).toEqual([]);
    // The panel stays open across pages, as a person left it
    await headerButton(w, 'Filters')!.trigger('click');
  });

  // The stop the tour opens, Innsbruck main station of the test data
  const tourStop = 'at:47:1187:1:30250';
  const answerStops = (ids: string[]) => {
    const stop = recorded<Entity>('stop');
    transit.answers[`/${gtfs}/stops`] = {
      ...recorded<EntityPage>('routes'),
      type: 'stops',
      matched: ids.length,
      next: undefined,
      items: ids.map((id) => ({ ...stop.row, _id: id, stop_id: id })),
    };
  };

  it("highlights the tour's stop row whole, to open it", async () => {
    answerStops(['at:43:4848:1:71731', tourStop]);
    const w = await openPage(`${page}?tab=stops`);
    await settle(() => rows(w).length === 2);
    const [open] = await whenTourStepsPresent(whatsNew, ['gtfs-stop-open']);
    expect(open.target).toBe(rows(w)[1].element);
  });

  it('highlights the first stop row when the tour stop is not listed', async () => {
    answerStops(['at:43:4848:1:71731', 'at:44:41164:10:71721']);
    const w = await openPage(`${page}?tab=stops`);
    await settle(() => rows(w).length === 2);
    const [open] = await whenTourStepsPresent(whatsNew, ['gtfs-stop-open']);
    expect(open.target).toBe(rows(w)[0].element);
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
      'Direction ID = Inbound (1)',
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

  it('keeps a value holding ~ whole', async () => {
    transit.answers[`/${gtfs}/trips`] = {
      ...tripsPage,
      items: [{ ...trip.row, service_id: 'T0~night' }],
    };
    transit.answers[`/${gtfs}/trips/${trip.id}/refs`] = {
      version: trip.version,
      refs: [{ column: 'service_id', id: 'T0~night', type: 'calendar_dates' }],
    };
    const w = await openPage(`${page}?tab=trips`);
    const link = () =>
      w
        .findAll('[data-test="transit-list"] tbody tr a')
        .find((a) => a.text() === 'T0~night');
    await settle(() => link() != null);
    expect(decodeURIComponent(link()!.attributes('href')!)).toBe(
      `${page}?tab=calendar_dates&f=service_id.eq.T0~night`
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
  it('says a dataset has no graph yet', async () => {
    transit.failures[`/${gtfs}`] = 404;
    const w = await openPage(page);
    await settle(() => w.find('[data-test="transit-no-graph"]').exists());
    expect(w.find('[data-test="transit-no-graph"] h2').text()).toBe(
      'This dataset has no graph yet'
    );
    expect(w.find('[data-test="transit-no-graph"] a').attributes('href')).toBe(
      catalogDatasetUrl(gtfs)
    );
  });

  it.each([
    ['busy', 503],
    ['unreachable', 0],
  ])('says the service is unavailable when it is %s', async (_, status) => {
    transit.failures[`/${gtfs}`] = status;
    const w = await openPage(page);
    await settle(() => w.find('[data-test="transit-unavailable"]').exists());
    const alert = w.find('[role="alert"]');
    expect(alert.text()).toContain(
      'The timetable data is unavailable right now'
    );
    delete transit.failures[`/${gtfs}`];
    await alert.find('[data-test="transit-retry"]').trigger('click');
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

  it("renders the target of the What's new tour on a stop: its departures", async () => {
    const id = 'it:22021:2706:0:2319';
    answerEntity('stops', id, recorded('stop'));
    const w = await openPage(record('stops', id));
    await settle(() => w.find('[data-tour="category-departures"]').exists());
    const [departures] = await whenTourStepsPresent(whatsNew, [
      'gtfs-stop-departures',
    ]);
    expect(departures.target?.getAttribute('data-tour')).toMatch(
      /^category-(departures|select)$/
    );
  });

  it('shows its typed values in Main, its references apart', async () => {
    answerEntity('trips', trip, recorded('trip'));
    const w = await openPage(record('trips', trip));
    await settle(() =>
      w.find('[data-test="subcategory-item-trip-headsign"]').exists()
    );
    expect(
      w.find('[data-test="subcategory-item-trip-headsign"]').text()
    ).toContain('Bronzolo Raif');
    expect(w.find('[data-test="subcategory-item-route-id"]').exists()).toBe(
      false
    );
    expect(w.find('[data-test="table-view-link"]').text()).toBe('Trips');
  });

  it('links a reference to its target in the app, named', async () => {
    answerEntity('trips', trip, recorded('trip'));
    answer(`/trips/${trip}/refs`, 'trip-refs');
    const w = await openPage(record('trips', trip, '#references'));
    await settle(() =>
      w.find('[data-test="subcategory-item-route-id"]').exists()
    );
    const box = w.find('[data-test="subcategory-item-route-id"]');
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
      `GET ${querifyUrl}/${gtfs}/trips/${encodeURIComponent(trip)}`
    );
    expect(w.find('[data-test="transit-raw"] pre').text()).toContain(
      '"trip_headsign": "Bronzolo Raif"'
    );
  });
});

describe('a NeTEx archive', () => {
  const netexPage = `/catalog/datasets/${netex}`;
  const recordOf = (type: string, id: string, hash = '') =>
    `${netexPage}/records/${encodeURIComponent(`${type}:${id}`)}${hash}`;

  // An entity of the NeTEx archive with its references and referrers
  const answerNode = (
    type: string,
    id: string,
    entity: unknown,
    refs: unknown = { version: 'v', refs: [] },
    referrers: unknown = { version: 'v', referrers: [] }
  ) => {
    const path = `/${netex}/${type}/${id}`;
    transit.answers[path] = entity;
    transit.answers[`${path}/refs`] = refs;
    transit.answers[`${path}/referrers`] = referrers;
  };

  beforeEach(() => {
    transit.answers[`/${netex}`] = recorded('netex-graph');
  });

  const zone = 'test:TariffZone:long';
  const interchange = 'test:ServiceJourneyInterchange:1';
  const journey = 'it:apb:ServiceJourney:905003B-Holzer-5-1-85860:TA:';

  it('shows the XML of a node, and says when the service cut it', async () => {
    answerNode('tariff_zone', zone, recorded('netex-tariff-zone'));
    const w = await openPage(recordOf('tariff_zone', zone, '#xml'));
    await settle(() => w.find('[data-test="subcategory-item-xml"]').exists());
    expect(w.find('[data-test="subcategory-item-xml"]').text()).toContain(
      '<TariffZone id="test:TariffZone:long" version="1">'
    );
    expect(w.find('[data-test="transit-detail"]').text()).toContain(
      'The service cut this XML at its size bound'
    );
  });

  const interchangeRefs = `/${netex}/service_journey_interchange/${interchange}/refs`;

  // The interchange's references in three pages, cursors 3 and 6
  const answerPagedRefs = () => {
    const all = recorded<ReferenceList>('netex-interchange-refs');
    answerNode(
      'service_journey_interchange',
      interchange,
      recorded('netex-interchange'),
      { version: all.version, refs: all.refs.slice(0, 3), next: '3' }
    );
    transit.answers[`${interchangeRefs}?cursor=3`] = recorded(
      'netex-interchange-refs-page'
    );
    transit.answers[`${interchangeRefs}?cursor=6`] = {
      version: all.version,
      refs: all.refs.slice(6),
    };
  };

  const referenceItems = (w: Awaited<ReturnType<typeof openPage>>) =>
    w.findAll('[data-test^="subcategory-item-"]');

  const moreReferences = (w: Awaited<ReturnType<typeof openPage>>) =>
    w.find('[data-test="transit-more-references"]');

  it('loads the references of a node a page at a time, the pages in the address', async () => {
    answerPagedRefs();
    const w = await openPage(
      recordOf('service_journey_interchange', interchange, '#references')
    );
    await settle(() => moreReferences(w).exists());
    expect(referenceItems(w)).toHaveLength(3);
    await moreReferences(w).trigger('click');
    await settle(() => referenceItems(w).length === 6);
    expect(query().refpages).toBe('2');
    expect(transit.served).toContain(`${interchangeRefs}?cursor=3`);
    await moreReferences(w).trigger('click');
    await settle(() => referenceItems(w).length === 8);
    expect(query().refpages).toBe('3');
    expect(moreReferences(w).exists()).toBe(false);
  });

  it('shows only the reference pages the address names after going back', async () => {
    answerPagedRefs();
    const w = await openPage(
      recordOf('service_journey_interchange', interchange, '#references')
    );
    await settle(() => moreReferences(w).exists());
    await moreReferences(w).trigger('click');
    await settle(() => referenceItems(w).length === 6);
    router.back();
    await settle(() => query().refpages === undefined);
    await settle(() => referenceItems(w).length === 3);
    expect(moreReferences(w).exists()).toBe(true);
  });

  it('loads again the reference pages a shared link names', async () => {
    answerPagedRefs();
    const w = await openPage(
      recordOf(
        'service_journey_interchange',
        interchange,
        '?refpages=3#references'
      )
    );
    await settle(() => referenceItems(w).length === 8);
    expect(transit.served).toEqual(
      expect.arrayContaining([
        `${interchangeRefs}?cursor=3`,
        `${interchangeRefs}?cursor=6`,
      ])
    );
  });

  it('says a page of references failed, and retries it', async () => {
    answerPagedRefs();
    const w = await openPage(
      recordOf('service_journey_interchange', interchange, '#references')
    );
    await settle(() => moreReferences(w).exists());
    transit.failures[`${interchangeRefs}?cursor=3`] = 503;
    await moreReferences(w).trigger('click');
    await settle(() =>
      w.find('[data-test="transit-more-references-failed"]').exists()
    );
    expect(referenceItems(w)).toHaveLength(3);
    expect(w.text()).toContain('The timetable data is unavailable right now');
    delete transit.failures[`${interchangeRefs}?cursor=3`];
    await w.find('[data-test="transit-retry"]').trigger('click');
    await settle(() => referenceItems(w).length === 6);
  });

  it('marks an ambiguous reference and links each type it may name', async () => {
    answerNode(
      'service_journey_interchange',
      interchange,
      recorded('netex-interchange'),
      recorded('netex-interchange-refs')
    );
    const w = await openPage(
      recordOf('service_journey_interchange', interchange, '#references')
    );
    await settle(() =>
      w.find('[data-test="transit-detail"]').text().includes('ambiguous')
    );
    const link = w
      .findAll('[data-test="transit-detail"] a')
      .find((a) => a.text() === 'Responsibility sets');
    expect(decodeURIComponent(link!.attributes('href')!)).toBe(
      `${netexPage}/records/responsibility_set:it:apb:Authority:apb:`
    );
  });

  it('opens a node referrer with the filter the service names', async () => {
    answerNode(
      'service_journey',
      journey,
      recorded('netex-journey'),
      recorded('netex-journey-refs'),
      recorded('netex-journey-referrers')
    );
    const w = await openPage(
      recordOf('service_journey', journey, '#referenced-by')
    );
    await settle(() =>
      w
        .find(
          '[data-test="subcategory-item-servicejourneyinterchange-by-refs"]'
        )
        .exists()
    );
    const link = w.find(
      '[data-test="subcategory-item-servicejourneyinterchange-by-refs"] a'
    );
    expect(decodeURIComponent(link.attributes('href')!)).toBe(
      `${netexPage}?tab=service_journey_interchange&f=refs.has.service_journey~${journey}`
    );
  });

  it('opens a node whose id repeats by its numbered id', async () => {
    const id = 'test:NoticeAssignment:twice@2';
    const row = recorded<EntityPage>('netex-notice-assignments-repeated')
      .items[1];
    answerNode(
      'notice_assignment',
      id,
      { version: 'v', type: 'notice_assignment', id, row },
      recorded('netex-repeated-refs')
    );
    const w = await openPage(recordOf('notice_assignment', id, '#xml'));
    await settle(() => w.find('[data-test="subcategory-item-xml"]').exists());
    expect(transit.served).toContain(`/${netex}/notice_assignment/${id}`);
    expect(w.find('[data-test="subcategory-item-xml"]').text()).toContain(
      'order="2"'
    );
  });

  it('links a reference to a versioned line to that version', async () => {
    const route = 'it:apb:Route:90-500-B-26a-1-1/R:';
    answerNode(
      'route',
      route,
      {
        version: 'v',
        type: 'route',
        id: route,
        row: { _id: route, id: route },
      },
      recorded('netex-route-refs')
    );
    const w = await openPage(recordOf('route', route, '#references'));
    await settle(() =>
      w.find('[data-test="subcategory-item-line"] a').exists()
    );
    expect(
      decodeURIComponent(
        w.find('[data-test="subcategory-item-line"] a').attributes('href')!
      )
    ).toBe(`${netexPage}/records/line:it:apb:Line:90500B.26a:~2`);
  });

  it('opens a versioned line by its id alone', async () => {
    const line = 'it:apb:Line:90500B.26a:';
    answerNode('line', line, recorded('netex-line-now'));
    const w = await openPage(recordOf('line', line));
    await settle(() =>
      w.find('[data-test="subcategory-item-public-code"]').exists()
    );
    expect(transit.served).toContain(`/${netex}/line/${line}`);
    expect(w.find('[data-test="subcategory-item-version"]').text()).toContain(
      '2'
    );
  });

  it('shows the passing times of a service journey with their day offsets', async () => {
    answerNode('service_journey', journey, recorded('netex-journey'));
    transit.answers[
      `/${netex}/service_journey/${journey}/lenses/passing-times`
    ] = recorded('netex-passing-times');
    const w = await openPage(
      recordOf('service_journey', journey, '#passing-times')
    );
    const rows = () =>
      w.findAll('[data-test="transit-passing-times"] tbody tr');
    await settle(() => rows().length > 0);
    expect(
      text(
        w,
        '[data-test="transit-passing-times"] tbody tr td:nth-child(5)'
      ).slice(0, 2)
    ).toEqual(['23:51', '00:00 +1 d']);
    expect(
      text(w, '[data-test="transit-passing-times"] tbody tr td:nth-child(2)')[0]
    ).toBe('Dobbiaco, Stazione Bus');
    const summary = w.find('[data-test="transit-passing-summary"]');
    expect(
      summary.findAll('a').map((a) => decodeURIComponent(a.attributes('href')!))
    ).toEqual([
      `${netexPage}/records/service_journey_pattern:it:apb:ServiceJourneyPattern:90500B.26a100104:`,
      `${netexPage}/records/day_type:it:apb:DayType:TA_6:`,
    ]);
    const place = w.find(
      '[data-test="transit-passing-times"] tbody tr td:nth-child(3) a'
    );
    expect(place.text()).toBe('Dobbiaco, Stazione');
    expect(decodeURIComponent(place.attributes('href')!)).toBe(
      `${netexPage}/records/stop_place:it:apb:StopPlace:it-22021-1219:`
    );
  });

  it('names a quay once when the stop point has no name', async () => {
    const lens = recorded<PassingTimesLens>('netex-passing-times');
    const [first] = lens.items;
    answerNode('service_journey', journey, recorded('netex-journey'));
    transit.answers[
      `/${netex}/service_journey/${journey}/lenses/passing-times`
    ] = {
      ...lens,
      items: [{ ...first, stopName: undefined }],
    };
    const w = await openPage(
      recordOf('service_journey', journey, '#passing-times')
    );
    await settle(() =>
      w.find('[data-test="transit-passing-times"] tbody tr').exists()
    );
    expect(
      text(w, '[data-test="transit-passing-times"] tbody tr td:nth-child(2)')
    ).toEqual(['Bus']);
  });

  const listLink = (w: Awaited<ReturnType<typeof openPage>>, text: string) =>
    w
      .findAll('[data-test="transit-list"] tbody tr a')
      .find((a) => a.text() === text);

  it('opens a node from a reference value as the document has it', async () => {
    transit.answers[`/${netex}/stop_place`] = {
      version: 'v',
      type: 'stop_place',
      items: [
        { _id: 's1', id: 's1', topographic_place_ref: 'x@2' },
        { _id: 's2', id: 's2', topographic_place_ref: 'a%b' },
      ],
      matched: 2,
      estimated: false,
    };
    const node = recorded<Entity>('netex-tariff-zone');
    answerNode('topographic_place', 'x%402', {
      ...node,
      type: 'topographic_place',
      id: 'x%402',
      row: { ...node.row, _id: 'x%402' },
    });
    const w = await openPage(`${netexPage}?tab=stop_place`);
    await settle(() => listLink(w, 'a%b') != null);
    expect(decodeURIComponent(listLink(w, 'a%b')!.attributes('href')!)).toBe(
      `${netexPage}/records/topographic_place:a%25b`
    );
    await router.push(listLink(w, 'x@2')!.attributes('href')!);
    await settle(() =>
      transit.served.includes(`/${netex}/topographic_place/x%402`)
    );
    await settle(() => w.find('[data-test="transit-detail"]').exists());
  });

  it('opens the parent of a repeat by the id it is served by', async () => {
    const parent = 'it:apb:ResponsibilitySet:1_Holzer:@2';
    transit.answers[`/${netex}/responsibility_role_assignment`] = {
      version: 'v',
      type: 'responsibility_role_assignment',
      items: [{ _id: 'r1', id: 'r1', parent }],
      matched: 1,
      estimated: false,
    };
    const w = await openPage(`${netexPage}?tab=responsibility_role_assignment`);
    await settle(() => listLink(w, parent) != null);
    expect(decodeURIComponent(listLink(w, parent)!.attributes('href')!)).toBe(
      `${netexPage}/records/responsibility_set:${parent}`
    );
  });

  it('opens a candidate node by its escaped id, a typed candidate as it is', async () => {
    const all = recorded<ReferenceList>('netex-interchange-refs');
    const id = 'it:apb:Authority:apb@x';
    answerNode(
      'service_journey_interchange',
      interchange,
      recorded('netex-interchange'),
      {
        ...all,
        refs: all.refs.map((r) => (r.candidates == null ? r : { ...r, id })),
      }
    );
    const w = await openPage(
      recordOf('service_journey_interchange', interchange, '#references')
    );
    const candidate = (title: string) =>
      w
        .findAll('[data-test="transit-detail"] a')
        .find((a) => a.text() === title);
    await settle(() => candidate('Responsibility sets') != null);
    expect(
      decodeURIComponent(candidate('Responsibility sets')!.attributes('href')!)
    ).toBe(`${netexPage}/records/responsibility_set:it:apb:Authority:apb%40x`);
    expect(
      decodeURIComponent(candidate('Authorities')!.attributes('href')!)
    ).toBe(`${netexPage}/records/authority:${id}`);
  });

  // A route list of one row whose line_ref names the line by its id alone
  const answerRoutes = () => {
    const route = 'it:apb:Route:90-500-B-26a-1-1/R:';
    transit.answers[`/${netex}/route`] = {
      version: 'v',
      type: 'route',
      items: [{ _id: route, id: route, line_ref: 'it:apb:Line:90500B.26a:' }],
      matched: 1,
      estimated: false,
    };
    return `/${netex}/route/${route}/refs`;
  };
  const lineLink = (w: Awaited<ReturnType<typeof openPage>>) =>
    w
      .findAll('[data-test="transit-list"] tbody tr a')
      .find((a) => a.text() === 'it:apb:Line:90500B.26a:');

  it('links a line_ref of the list to the line version the service resolves', async () => {
    transit.answers[answerRoutes()] = recorded('netex-route-refs');
    const w = await openPage(`${netexPage}?tab=route`);
    await settle(
      () => lineLink(w)?.attributes('href')?.includes('~2') === true
    );
    expect(decodeURIComponent(lineLink(w)!.attributes('href')!)).toBe(
      `${netexPage}/records/line:it:apb:Line:90500B.26a:~2`
    );
  });

  it('links a line_ref by its id alone when the service cannot resolve it', async () => {
    const refs = answerRoutes();
    const w = await openPage(`${netexPage}?tab=route`);
    await settle(() => transit.served.includes(refs));
    await settle(() => lineLink(w) != null);
    expect(decodeURIComponent(lineLink(w)!.attributes('href')!)).toBe(
      `${netexPage}/records/line:it:apb:Line:90500B.26a:`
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
    transit.answers[`/${gtfs}/stops/${id}/lenses/departures`] = {
      ...base,
      stop: id,
      stops: [id, 'p1', 'p2', 'p3'],
      departures: [
        { ...departure, stopId: 'p1', stopName: 'Station' },
        { ...departure, stopId: 'p2', stopName: 'East' },
        { ...departure, stopId: 'p3', stopName: 'Station' },
      ],
    };
    for (const [key, name, code] of [
      [id, 'Station', null],
      ['p1', 'Station', 'A'],
      ['p2', 'East', null],
      ['p3', 'Station', null],
    ]) {
      const entity = entityOf('stops', key!, 'stop', 'stop_id');
      answerEntity('stops', key!, {
        ...entity,
        row: { ...entity.row, stop_name: name, platform_code: code },
      });
    }
    const w = await openPage(
      lensPage('stops', id, '#departures', '?date=2026-12-01')
    );
    await settle(() =>
      text(
        w,
        '[data-test="transit-departures"] tbody tr td:nth-child(4)'
      ).includes('A')
    );
    expect(
      text(w, '[data-test="transit-departures"] tbody tr td:nth-child(4)')
    ).toEqual(['A', 'East', 'p3']);
  });

  it('lists the departures of a stop on the day of the address', async () => {
    answerEntity('stops', stop, recorded('stop'));
    answer(`/stops/${stop}/lenses/departures`, 'departures');
    const w = await openPage(
      lensPage('stops', stop, '#departures', '?date=2026-12-01')
    );
    await settle(() => departureRows(w).length > 0);
    expect(transit.served).toContain(
      `/${gtfs}/stops/${stop}/lenses/departures?date=2026-12-01`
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
    answer(`/stops/${id}/lenses/departures`, 'departures-after-midnight');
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
    answer(`/stops/${id}/lenses/departures`, 'departures-station');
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
    answer(`/stops/${stop}/lenses/departures`, 'departures');
    await openPage(lensPage('stops', stop, '#departures'));
    await settle(() => query().date != null);
    expect(query().date).toBe('2026-12-01');
    expect(transit.served).toContain(`/${gtfs}/agency?limit=1`);
    vi.useRealTimers();
  });

  it('shows the stop sequence of a trip and the frequencies that repeat it', async () => {
    const id = '128.T0.1-111-26a-8.19.R';
    answerEntity('trips', id, entityOf('trips', id, 'trip', 'trip_id'));
    answer(`/trips/${id}/lenses/stop-sequence`, 'stop-sequence-frequency');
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
    answer(`/trips/${id}/lenses/stop-sequence`, 'stop-sequence-after-midnight');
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
    answer(`/calendar/${id}/lenses/dates`, 'service-dates');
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
