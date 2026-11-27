// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { router } from '@/routes';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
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

vi.mock('@/domain/auth/keycloak', () => ({
  keycloak: { createAccountUrl: () => '' },
}));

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
    '/catalog/distributions/bike-sharing.me?tab=feed&feed=station_status'
  );
  await settle(() => w.find('[data-test="feed-tree"]').exists());
  expect(w.find('[data-test="feed-request"]').text()).toBe(
    `GET ${base}/me/2.1/station_status.json`
  );
  await rows(w)[0].trigger('click');
  await settle(() => router.currentRoute.value.query.feed === 'gbfs');
});

it('says a system lists no stations and leaves its other parts open', async () => {
  const w = await openPage('/catalog/distributions/bike-sharing.bz');
  await settle(() => w.find('[data-test="gbfs-no-stations"]').exists());
  expect(w.find('[data-test="gbfs-no-stations"]').text()).toContain(
    'station_information: read'
  );
});
