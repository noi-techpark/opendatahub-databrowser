// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '@/routes';
import { mapDefaultCoordinates, mapDefaultZoom } from '@/components/map/consts';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import TableDataEmpty from '../../datasets/ui/tableView/TableDataEmpty.vue';
import {
  closePage,
  openPage,
  settle,
  text,
} from '../../../pages/__fixtures__/catalogPages';
import {
  http,
  type RecordedDistribution,
} from '../../../pages/__fixtures__/recordedHttp';

// The GBFS body mounted through the real routes, every feed of the system
// answered from the recorded samples of this folder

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

const base = 'https://gbfs.otp.opendatahub.com';

const system = (code: string): RecordedDistribution =>
  ({
    id: `bike-sharing.${code}`,
    datasetId: 'bike-sharing',
    detail: { en: { title: code } },
    hasLanguage: ['en'],
    standard: { name: 'gbfs', version: '2.1' },
    mediaType: 'application/json',
    nature: 'static',
    lifecycle: 'supported',
    accessURL: `${base}/${code}/2.1/gbfs.json`,
    providers: [],
  }) as RecordedDistribution;

const folders: Record<string, string> = { me: 'merano', bz: 'bolzano' };

const feed = vi.fn(async (url: string) => {
  const [, code, name] = /\/(me|bz)\/2\.1\/(\w+)\.json$/.exec(url) ?? [];
  try {
    return new Response(
      readFileSync(
        `src/domain/viewers/gbfs/__fixtures__/gbfs-${folders[code]}/${name}.json`
      )
    );
  } catch {
    return new Response('', { status: 404 });
  }
});

const rows = (w: Awaited<ReturnType<typeof openPage>>) => w.findAll('tbody tr');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 10, 27, 9, 35));
  http.reset();
  http.distributions = [...http.distributions, system('me'), system('bz')];
  http.answers['/v1/datasets/bike-sharing'] = {
    id: 'bike-sharing',
    detail: { en: { title: 'Bike sharing' } },
    hasLanguage: ['en'],
    tags: [],
    categories: ['mobility'],
  };
  vi.stubGlobal('fetch', feed);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'debug').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  closePage();
});

it('lists the stations with what they have and what they report', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.me');
  await settle(() => rows(w).length > 0);
  expect(text(w, 'thead th')).toEqual([
    'Station',
    'Available',
    'Last reported',
    'State',
    'Capacity',
  ]);
  expect(rows(w)[0].text()).toContain('0 bikes · 1000 docks');
});

it('ticks the ages without rebuilding the rows or the map layers', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.me');
  await settle(() => rows(w).length > 0);
  const table = w.findComponent(TableContent);
  const map = w.findComponent({ name: 'MapView' });
  const [rowsBefore, layersBefore] = [table.props('rows'), map.props('layers')];
  const ageBefore = text(w, 'tbody tr td:nth-child(3)')[0];
  vi.setSystemTime(Date.now() + 60_000);
  await new Promise((resolve) => setTimeout(resolve, 1100));
  expect(text(w, 'tbody tr td:nth-child(3)')[0]).not.toBe(ageBefore);
  expect(table.props('rows')).toBe(rowsBefore);
  expect(map.props('layers')).toBe(layersBefore);
});

it('keeps the parts of the system as tabs of the one page', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.me');
  await settle(() => rows(w).length > 0);
  expect(
    text(w, '[data-test^="live-tab-"]').map((tab) => tab.split(' ')[0])
  ).toEqual(['Stations', 'Free', 'System', 'Feeds']);
});

it('shows the answer of the feed chosen in the Feeds part', async () => {
  const w = await openPage(
    '/catalog/distributions/bike-sharing.me?tab=feed#station_status'
  );
  await settle(() => w.find('[data-test="feed-tree"]').exists());
  expect(w.find('[data-test="feed-request"]').text()).toBe(
    `GET ${base}/me/2.1/station_status.json`
  );
});

it('opens the Feeds part on the overview of the discovery file', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.me?tab=feed');
  await settle(() => w.find('[data-test="gbfs-feeds"]').exists());
  expect(w.find('[data-test="feed-tree"]').exists()).toBe(false);
  expect(w.find('[data-test="gbfs-feeds"]').text()).toContain('GBFS version');
});

it('draws the System part as categories of the content detail', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.me?tab=system');
  await settle(() => w.find('[data-test="gbfs-system"]').exists());
  expect(
    ['system', 'vehicle-types', 'pricing', 'hours', 'regions'].every((slug) =>
      w.find(`[data-test="desktop-main-category-${slug}"]`).exists()
    )
  ).toBe(true);
});

it('says a system lists no stations and leaves its other parts open', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.bz');
  await settle(() => w.find('[data-test="gbfs-no-stations"]').exists());
  expect(w.find('[data-test="gbfs-no-stations"]').text()).toContain(
    'station_information: read'
  );
});

it('keeps the empty table of a system with no stations to its own size', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.bz');
  await settle(() => w.find('[data-test="dataset-table-no-results"]').exists());
  expect(w.findComponent(TableDataEmpty).exists()).toBe(false);
  expect(w.find('[data-test="gbfs-no-match"]').exists()).toBe(false);
});

it('says the filters leave no station of those the system lists', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.me?renting=1');
  await settle(() => w.find('[data-test="gbfs-no-match"]').exists());
  expect(w.find('[data-test="gbfs-no-match"]').text()).toBe(
    'No station matches the filters; the system lists 6.'
  );
  expect(w.findComponent(TableDataEmpty).exists()).toBe(false);
});

describe('the map of a system that places nothing', () => {
  const map = async () => {
    const w = await openPage('/catalog/distributions/bike-sharing.bz');
    await settle(() => w.find('[data-test="gbfs-no-stations"]').exists());
    return w.findComponent({ name: 'MapView' });
  };

  it('frames the area of the distribution in the catalog', async () => {
    const area = [11.3, 46.47, 11.39, 46.52];
    http.distributions = http.distributions.map((d) =>
      d.id === 'bike-sharing.bz' ? { ...d, enhancement: { bbox: area } } : d
    );
    expect((await map()).props('bounds')).toEqual(area);
  });

  it('opens on the default view without an area, not on the world', async () => {
    const view = await map();
    expect(view.props('bounds')).toBeUndefined();
    expect(view.props('center')).toEqual([
      mapDefaultCoordinates.lng,
      mapDefaultCoordinates.lat,
    ]);
    expect(view.props('zoom')).toBe(mapDefaultZoom);
  });
});

it('lists every feed with its state in the overview of the Feeds part', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.bz?tab=feed');
  await settle(() => w.find('[data-test="gbfs-feeds"]').exists());
  const overview = w.find('[data-test="gbfs-feeds"]').text();
  expect(overview).toContain('Feeds');
  for (const name of ['system_information', 'station_status']) {
    expect(overview).toContain(name);
  }
  expect(overview).toMatch(/read/);
});

it('leaves a hash of the System part behind when the Feeds tab opens', async () => {
  const w = await openPage(
    '/catalog/distributions/bike-sharing.me?tab=system#pricing'
  );
  await settle(() => w.find('[data-test="gbfs-system"]').exists());
  expect(router.currentRoute.value.hash).toBe('#pricing');
  await w.find('[data-test="live-tab-feed"]').trigger('click');
  await settle(() => w.find('[data-test="gbfs-feeds"]').exists());
  expect(router.currentRoute.value.query.tab).toBe('feed');
  expect(router.currentRoute.value.hash).toBe('');
});

it('drops a hash that names no feed once, as the Feeds part opens', async () => {
  const replace = vi.spyOn(router, 'replace');
  const w = await openPage(
    '/catalog/distributions/bike-sharing.me?tab=feed#pricing'
  );
  await settle(() => w.find('[data-test="gbfs-feeds"]').exists());
  expect(router.currentRoute.value.fullPath).toBe(
    '/catalog/distributions/bike-sharing.me?tab=feed'
  );
  expect(replace).toHaveBeenCalledTimes(1);
});

it('keeps the tab links free of the hash and of its absorption by a value', async () => {
  const w = await openPage(
    '/catalog/distributions/bike-sharing.me?tab=feed&region=me#station_status'
  );
  await settle(() => w.find('[data-test="live-tab-system"]').exists());
  expect(w.find('[data-test="live-tab-system"]').attributes('href')).toBe(
    '/catalog/distributions/bike-sharing.me?tab=system&region=me'
  );
});
