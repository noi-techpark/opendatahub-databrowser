// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { flushPromises } from '@vue/test-utils';
import { whenTourStepsPresent } from 'opendatahub-vue-design/tour-testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  MapFeatureInput,
  MapFeatureStyle,
  MapLayerSpec,
  MapLiveSource,
} from 'opendatahub-vue-design/map';
import { router } from '@/routes';
import { whatsNew } from '../../tour/whatsNew';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import {
  closePage,
  headerButton,
  headerControls,
  openPage,
  settle,
  text,
} from '../../../pages/__fixtures__/catalogPages';
import {
  http,
  type RecordedCatalogDataset,
} from '../../../pages/__fixtures__/recordedHttp';

// The realtime bodies mounted through the real routes, the catalog recorded
// and every feed answered from the recorded samples of this folder

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } =
    await import('../../../pages/__fixtures__/recordedHttp');
  actual.default.defaults.adapter = recordedAdapter(actual.AxiosError);
  return actual;
});

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

vi.mock('@/designSystem/map', async () => ({
  MapView: (await import('../../home/__fixtures__/homeHarness')).mapViewStub,
}));

vi.setConfig({ testTimeout: 20000 });

const gtfsRt = 'https://gtfs.api.opendatahub.com/v1/realtime/sta-time-tables';
const siri = 'https://siri.api.opendatahub.com/v1/rest';

const catalogDataset = (
  id: string,
  name: string,
  entity: string,
  mediaType: string,
  accessURL: string
): RecordedCatalogDataset =>
  ({
    id: `sta-public-transport.${id}`,
    collectionId: 'sta-public-transport',
    detail: { en: { title: id } },
    hasLanguage: ['en'],
    standard: { name, entity, version: '2.0' },
    mediaType,
    nature: 'realtime',
    lifecycle: 'supported',
    accessURL,
    providers: [],
  }) as RecordedCatalogDataset;

const catalogDatasets = [
  catalogDataset(
    'vehicles',
    'gtfs-rt',
    'VehiclePosition',
    'application/json',
    `${gtfsRt}/vehicle-positions`
  ),
  catalogDataset(
    'trips',
    'gtfs-rt',
    'TripUpdate',
    'application/json',
    `${gtfsRt}/trip-updates`
  ),
  catalogDataset(
    'trips-pb',
    'gtfs-rt',
    'TripUpdate',
    'application/x-protobuf',
    `${gtfsRt}/trip-updates`
  ),
  catalogDataset(
    'alerts',
    'gtfs-rt',
    'Alert',
    'application/json',
    `${gtfsRt}/service-alerts`
  ),
  catalogDataset('siri-vm', 'siri', 'VM', 'application/xml', `${siri}/vm`),
  catalogDataset('siri-et', 'siri', 'ET', 'application/xml', `${siri}/et`),
  catalogDataset(
    'siri-sx-json',
    'siri',
    'SX',
    'application/json',
    `${siri}/sx`
  ),
];

const recorded = (name: string) =>
  readFileSync(`src/domain/viewers/realtime/__fixtures__/${name}`);

// The sample each feed answers with, by URL and the type asked for
const samples: Record<string, string> = {
  [`${gtfsRt}/vehicle-positions application/json`]:
    'sta-gtfs-rt-vehicle-positions.json',
  [`${gtfsRt}/trip-updates application/json`]: 'sta-gtfs-rt-trip-updates.json',
  [`${gtfsRt}/trip-updates application/x-protobuf`]:
    'sta-gtfs-rt-trip-updates.pb',
  [`${gtfsRt}/service-alerts application/json`]:
    'sta-gtfs-rt-service-alerts.json',
  [`${siri}/vm application/xml, text/xml`]: 'sta-siri-vm.xml',
  [`${siri}/et application/xml, text/xml`]: 'sta-siri-et-empty.xml',
  [`${siri}/sx application/json`]: 'entur-siri-sx.json',
};

const feed = vi.fn(async (url: string, init: RequestInit) => {
  const accept = (init.headers as Record<string, string>).Accept;
  const sample = samples[`${url} ${accept}`];
  return sample == null
    ? new Response('', { status: 503 })
    : new Response(recorded(sample));
});

const open = (id: string, path = '') =>
  openPage(`/catalog/datasets/sta-public-transport.${id}${path}`);

const rows = (w: Awaited<ReturnType<typeof openPage>>) => w.findAll('tbody tr');

const query = () => router.currentRoute.value.query;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 10, 27, 9, 35));
  http.reset();
  http.catalogDatasets = [...http.catalogDatasets, ...catalogDatasets];
  http.answers['/v1/collections/sta-public-transport'] = {
    id: 'sta-public-transport',
    detail: { en: { title: 'STA public transport' } },
    hasLanguage: ['en'],
    tags: [],
    categories: ['mobility'],
  };
  vi.stubGlobal('fetch', feed);
  feed.mockClear();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'debug').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  closePage();
});

describe('the GTFS-RT body', () => {
  it("renders the targets of the What's new tour on the vehicles and on one vehicle", async () => {
    const w = await open('vehicles');
    await settle(() => rows(w).length > 0);
    const [, first] = await whenTourStepsPresent(whatsNew, [
      'vehicles-list',
      'vehicle-open',
    ]);
    expect(first.target?.getAttribute('href')).toMatch(/\/records\/2110$/);
    closePage();
    const record = await open('vehicles', '/records/2110');
    await settle(() => record.find('[data-test="vehicle-detail"]').exists());
    await whenTourStepsPresent(whatsNew, ['vehicle-detail']);
  });

  it('selects the pin of a vehicle row chosen in the table', async () => {
    const w = await open('vehicles');
    await settle(() => rows(w).length > 0);
    expect(rows(w)).toHaveLength(68);
    expect(text(w, 'thead th')).toEqual([
      'Vehicle',
      'Last report',
      'Route',
      'Trip',
      'Detail',
    ]);
    await rows(w)[0].trigger('click');
    await settle(() => query().sel != null);
    expect(query().sel).toBe('vehicles:2110');
  });

  it('draws callouts from the lowest zoom, labelled by the name the row shows', async () => {
    const w = await open('vehicles');
    await settle(() => rows(w).length > 0);
    const map = w.findComponent({ name: 'MapView' });
    const [layer] = map.props('layers') as MapLayerSpec[];
    expect(layer.source).toMatchObject({
      type: 'live',
      marker: 'callout',
      calloutMinZoom: 0,
    });
    const features = (layer.source as MapLiveSource).features;
    const style = map.props('featureStyle') as (
      feature: MapFeatureInput
    ) => MapFeatureStyle | undefined;
    expect(features[0].title).toBe('182');
    expect(style({ ...features[0], layerId: 'vehicles' } as never)?.label).toBe(
      text(w, 'tbody tr td:nth-child(1) span:first-child')[0]
    );
  });

  it('links a vehicle row to its record', async () => {
    const w = await open('vehicles');
    await settle(() => rows(w).length > 0);
    const links = w.findAll('tbody tr [data-test="dataset-detail-link"]');
    expect(links[0].attributes('href')).toBe(
      '/catalog/datasets/sta-public-transport.vehicles/records/2110'
    );
  });

  it('ticks the ages without rebuilding the rows or the map layers', async () => {
    const w = await open('vehicles');
    await settle(() => rows(w).length > 0);
    const table = w.findComponent(TableContent);
    const map = w.findComponent({ name: 'MapView' });
    const [rowsBefore, layersBefore] = [
      table.props('rows'),
      map.props('layers'),
    ];
    const ageBefore = text(w, 'tbody tr td:nth-child(2)')[0];
    vi.setSystemTime(Date.now() + 60_000);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(text(w, 'tbody tr td:nth-child(2)')[0]).not.toBe(ageBefore);
    expect(table.props('rows')).toBe(rowsBefore);
    expect(map.props('layers')).toBe(layersBefore);
  });

  it('greys a vehicle that crosses five minutes without a new read, redrawing the pins and no rows or layers', async () => {
    const w = await open('vehicles');
    await settle(() => rows(w).length > 0);
    const table = w.findComponent(TableContent);
    const map = w.findComponent({ name: 'MapView' });
    const [rowsBefore, layersBefore] = [
      table.props('rows'),
      map.props('layers'),
    ];
    const styleBefore = map.props('featureStyle');
    const greyed = () => w.findAll('tbody tr td:nth-child(1) .text-gray-600');
    const before = greyed().length;
    vi.setSystemTime(Date.now() + 10 * 60_000);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(greyed().length).toBeGreaterThan(before);
    expect(table.props('rows')).toBe(rowsBefore);
    expect(map.props('layers')).toBe(layersBefore);
    expect(map.props('featureStyle')).not.toBe(styleBefore);
  });

  it('says no vehicle matches a filter that leaves none', async () => {
    const w = await open('vehicles', '?line=nowhere');
    await settle(() => w.find('[data-test="no-match"]').exists());
    expect(w.find('[data-test="no-match"]').text()).toBe(
      'No vehicles match the filters; the feed holds 68.'
    );
  });

  it('shows the delay filter of the address as a chip', async () => {
    const w = await open('trips', '?delay=5');
    await settle(() => rows(w).length > 0);
    expect(text(w, '[data-test="filter-chips"] li')).toEqual(['Delay ≥ 5 min']);
  });

  it('orders trips by their largest delay', async () => {
    const w = await open('trips', '?delay=5&sort=delay');
    await settle(() => rows(w).length > 0);
    const delays = text(w, 'tbody tr td:nth-child(2)');
    expect(delays[0]).toBe('+17 min');
    expect(delays.every((delay) => /^\+\d+ min$/.test(delay))).toBe(true);
  });

  it('reads protobuf when the catalog registers it', async () => {
    const w = await open('trips-pb');
    await settle(() => rows(w).length > 0);
    expect(feed.mock.calls[0][1]).toMatchObject({
      headers: { Accept: 'application/x-protobuf' },
    });
    expect(rows(w)).toHaveLength(2);
  });

  it('shows the alert texts in the language chosen in the address', async () => {
    const w = await open('alerts', '?lang=de');
    await settle(() => rows(w).length > 0);
    expect(text(w, 'tbody tr td:nth-child(3)')[0]).toBe('Markt');
  });

  it('offers the languages the feed has, Ladin included', async () => {
    const w = await open('alerts');
    await settle(() => rows(w).length > 0);
    expect(headerControls(w).language).toBe(false);
    await headerButton(w, 'Filters')!.trigger('click');
    await settle(() => w.find('[data-test="filter-lang"]').exists());
    await w.find('[data-test="filter-lang"] button').trigger('click');
    await flushPromises();
    // The select renders its open options outside the panel
    expect(
      [...document.querySelectorAll('[role="option"]')].map((option) =>
        option.textContent?.trim()
      )
    ).toEqual(['de', 'en', 'it', 'lld']);
  });

  const tripId =
    '271126_RAI_2502_1562559041681753354_it:apb:ServiceJourney:062502B-SAD_Bahn-51-24-33780:16970';

  it('opens a trip with its stop updates', async () => {
    const w = await open('trips', `/records/${encodeURIComponent(tripId)}`);
    await settle(() =>
      w.find('[data-test="realtime-record"] tbody tr').exists()
    );
    expect(w.find('h2').text()).toBe('Route 6-250-B-26a-24');
  });

  it('opens an alert through the content detail, with its enums as words', async () => {
    const w = await open('alerts', '/records/2026-4571508');
    await settle(() => w.find('[data-test="alert-detail"]').exists());
    expect(w.find('[data-test="alert-detail"]').text()).toContain(
      'Unknown effect (UNKNOWN_EFFECT)'
    );
    expect(w.find('[data-test="desktop-main-category-texts"]').exists()).toBe(
      true
    );
    expect(headerControls(w)).toMatchObject({
      search: 'absent',
      filters: 'absent',
      language: false,
    });
  });

  it('opens a vehicle with its fields and its position on the map', async () => {
    const w = await open('vehicles', '/records/2110');
    await settle(() => w.find('[data-test="vehicle-detail"]').exists());
    const detail = w.find('[data-test="vehicle-detail"]').text();
    expect(detail).toContain('182');
    expect(detail).toContain('46.498300');
    expect(detail).toContain('Stopped at (STOPPED_AT)');
    const map = w.findComponent({ name: 'MapView' });
    const [layer] = map.props('layers') as MapLayerSpec[];
    const { features, marker } = layer.source as MapLiveSource;
    expect(marker).toBe('callout');
    expect(features.map((feature) => feature.id)).toEqual(['2110']);
  });

  it('lists every field of the vehicle entity in a category of the detail', async () => {
    const w = await open('vehicles', '/records/2110');
    await settle(() => w.find('[data-test="vehicle-detail"]').exists());
    await router.replace({ ...router.currentRoute.value, hash: '#entity' });
    await settle(() =>
      w.find('[data-test="vehicle-detail"]').text().includes('Fields (')
    );
    const detail = w.find('[data-test="vehicle-detail"]').text();
    expect(detail).toContain('vehicle.position.latitude');
    expect(detail).toContain('vehicle.trip.route_id');
  });

  it('says a vehicle that left the feed is not in it any more', async () => {
    const w = await open('vehicles', '/records/nobody');
    await settle(() => w.find('[data-test="record-gone"]').exists());
    expect(w.find('[data-test="record-gone"]').text()).toContain(
      'holds no vehicle nobody'
    );
  });

  it('leads from a trip back to the list', async () => {
    const w = await open('trips', `/records/${encodeURIComponent(tripId)}`);
    await settle(() => w.find('[data-test="table-view-link"]').exists());
    expect(w.find('[data-test="table-view-link"]').attributes('href')).toBe(
      '/catalog/datasets/sta-public-transport.trips'
    );
  });

  it('shows the decoded answer in the Feed view', async () => {
    const w = await open('vehicles', '?tab=feed');
    await settle(() => w.find('[data-test="feed-tree"]').exists());
    expect(w.find('[data-test="feed-request"]').text()).toBe(
      `GET ${gtfsRt}/vehicle-positions`
    );
    expect(w.find('[data-test="feed-facts"]').text()).toContain('GTFS-RT JSON');
  });
});

describe('the SIRI body', () => {
  it('lists vehicle activities with their delay', async () => {
    const w = await open('siri-vm');
    await settle(() => rows(w).length > 0);
    expect(text(w, 'thead th')).toEqual([
      'Vehicle',
      'Last report',
      'Delay',
      'Line',
      'Journey',
      'Detail',
    ]);
    expect(text(w, 'tbody tr td:nth-child(3)')[0]).toBe('+2 min');
  });

  it('opens a vehicle of a SIRI feed by its VehicleRef', async () => {
    const w = await open('siri-vm', '/records/1868');
    await settle(() => w.find('[data-test="vehicle-detail"]').exists());
    expect(w.find('[data-test="vehicle-detail"]').text()).toContain('+2 min');
  });

  it('says plainly that a feed holds nothing right now', async () => {
    const w = await open('siri-et');
    await settle(() => w.find('[data-test="live-empty"]').exists());
    expect(w.find('[data-test="live-empty"]').text()).toBe(
      'The feed holds no trips right now'
    );
  });

  it('reads SIRI Lite JSON when the catalog registers it', async () => {
    const w = await open('siri-sx-json');
    await settle(() => rows(w).length > 0);
    expect(rows(w)).toHaveLength(3);
    expect(text(w, 'thead th')[0]).toBe('Severity');
  });

  it('names the error of a feed it could not read, with its address', async () => {
    feed.mockImplementation(async () => new Response('', { status: 503 }));
    const w = await open('siri-vm');
    await settle(() => w.find('[data-test="live-copy-url"]').exists());
    const alert = w.find('[role="alert"]');
    expect(alert.text()).toContain(
      'The feed could not be read: the feed answered with an error 503'
    );
    expect(alert.find('[data-test="live-copy-url"]').exists()).toBe(true);
  });
});
