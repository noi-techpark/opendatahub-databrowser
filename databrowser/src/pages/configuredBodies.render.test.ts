// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import {
  closePage,
  dataRequests,
  headerButton,
  headerControls,
  openPage as open,
  settle,
  tableReady,
  text,
} from './__fixtures__/catalogPages';
import { http } from './__fixtures__/recordedHttp';

// The render guard of the configured bodies: the content and the timeseries
// pages, header included, mounted through the real routes on recorded
// responses. Every viewer migration step keeps these assertions and the
// recorded DOM (__fixtures__/configuredBodies/dom/) unchanged; refresh the DOM
// with `vitest -u` only for a change that is meant to be visible.

vi.hoisted(() => {
  // Relative and local times in the cells
  process.env.TZ = 'Europe/Rome';
});

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } = await import('./__fixtures__/recordedHttp');
  actual.default.defaults.adapter = recordedAdapter(actual.AxiosError);
  return actual;
});

vi.mock('@/domain/auth/keycloak', () => ({
  signIn: { accountUrl: () => '' },
}));

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

// The JSON preview colours through Monaco, which loads for seconds in jsdom
// and would land in the recorded DOM or not depending on timing
vi.mock('monaco-editor', () => ({
  editor: {
    createModel: () => ({ dispose: () => {} }),
    colorize: async (text: string) =>
      text
        .split('\n')
        .map(
          (line) =>
            `<span class="mtk1">${line.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span><span class="mtk2"></span>`
        )
        .join('<br/>'),
  },
}));

vi.setConfig({ testTimeout: 20000 });

// Generated ids change with mount order and comments are not rendered, the
// rest of the DOM is what the page shows
const normalizedDom = (html: string): string =>
  JSON.stringify(
    html
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/(id|for|aria-[a-z]+)="[^"]*(headlessui|v-)[^"]*"/g, '$1="*"')
      .replace(/ data-v-[a-z0-9]+(="")?/g, '')
      .split('\n')
      .map((line) => line.trimEnd())
      .filter((line) => line.trim() !== ''),
    null,
    2
  ) + '\n';

// The page inside the site frame, whose header has tests of its own
const expectDom = (w: VueWrapper, name: string) =>
  expect(normalizedDom(w.get('main#main').html())).toMatchFileSnapshot(
    `__fixtures__/configuredBodies/dom/${name}.json`
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
  http.reset();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'debug').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  closePage();
});

const footer = (w: VueWrapper) =>
  w.text().match(/\d+ - \S+ out of\s\S+\sare shown/)?.[0];

const tableHeader = {
  search: 'enabled',
  filters: 'enabled',
  view: true,
  attributes: true,
  export: true,
  actions: true,
} as const;

const recordHeader = {
  ...tableHeader,
  search: 'disabled',
  filters: 'disabled',
} as const;

describe('the content table', () => {
  it('renders the header, the authored columns, the rows and the footer of accommodations', async () => {
    const w = await open('/catalog/distributions/accommodation.accommodations');
    await settle(tableReady);

    expect(headerControls(w)).toEqual({ ...tableHeader, language: true });
    expect(dataRequests()).toEqual([
      '/v1/Accommodation?pagesize=15&pagenumber=1&language=en',
      '/v1/PushResponseSearch',
    ]);
    expect(text(w, '#dataset-table thead th')).toEqual([
      'Title',
      'Image',
      'Accommodation Type',
      'Category',
      'Municipality',
      'Map',
      'Tags',
      'Languages',
      'Edited',
      'Source',
      'Source Active',
      'Published on',
      'Last Push',
      'Last Sync',
      'Push data',
      'Detail',
    ]);
    expect(text(w, '#dataset-table tbody tr:first-child td')).toEqual([
      '10- Bettzimmer im Restaurant Sternen',
      '',
      'Apartment',
      'Not categorized',
      'Elm',
      '',
      '',
      'de, it, en, fr',
      '3 days ago23.11.2026 10:32',
      'discoverswiss',
      'True',
      '',
      'Push',
      '3 days ago23.11.2026 10:32',
      'Send Push',
      'DetailActions',
    ]);
    expect(w.findAll('#dataset-table tbody tr')).toHaveLength(2);
    expect(footer(w)).toBe('1 - 15 out of 16220 are shown');
    expect(
      w.find('[data-test="dataset-table-paginator-next-page"]').exists()
    ).toBe(true);
    await expectDom(w, 'content-table');
  });
});

describe('a filtered and searched content table', () => {
  it('shows the search term and marks the filters in the header', async () => {
    const w = await open(
      '/catalog/distributions/accommodation.accommodations?rawfilter=eq(Active,true)&searchfilter=Hotel'
    );
    await settle(tableReady);

    expect(headerControls(w)).toEqual({ ...tableHeader, language: true });
    expect(
      (w.find('input#search-dataset').element as HTMLInputElement).value
    ).toBe('Hotel');
    const filters = headerButton(w, en.datasets.header.filters)!;
    expect(filters.find('span.rounded-full').exists()).toBe(true);
    expect(dataRequests()).toEqual([
      '/v1/Accommodation?pagesize=15&pagenumber=1&language=en&rawfilter=eq(Active,true)&searchfilter=Hotel',
      '/v1/PushResponseSearch',
    ]);
    await expectDom(w, 'content-table-filtered');
  });
});

describe('the content detail', () => {
  it('renders the header, the categories and the main data of an accommodation', async () => {
    const w = await open(
      '/catalog/distributions/accommodation.accommodations/records/0D502BB9-5856-4D77-8C13-D2533602B2E7'
    );
    await settle(
      (w) =>
        w.text().includes('General data') && !w.find('.animate-pulse').exists()
    );

    expect(headerControls(w)).toEqual({ ...recordHeader, language: true });
    expect(dataRequests()).toEqual([
      '/v1/Accommodation/0D502BB9-5856-4D77-8C13-D2533602B2E7',
    ]);
    expect(text(w, 'h1,h2,h3,h4')).toEqual([
      'Main data',
      'General data',
      'IDs',
      'Data states',
      'Source',
    ]);
    expect(w.text()).toContain(
      'Categorization *PropertiesText informationContactImagesSeason/ Opening hoursAdditional InformationLocationGPSODH TagsTagsLicenseMappingUpdate History'
    );
    expect(w.text()).toContain(
      'Shortname 10- Bettzimmer im Restaurant Sternen'
    );
    expect(w.text()).toContain('ID 0D502BB9-5856-4D77-8C13-D2533602B2E7');
    await expectDom(w, 'content-detail');
  });
});

describe('the static timeseries table', () => {
  it('renders the header, the station columns, the rows and the footer of parking stations', async () => {
    const w = await open('/catalog/distributions/parking-stations.inventory');
    await settle(tableReady);

    expect(headerControls(w)).toEqual({ ...tableHeader, language: false });
    expect(dataRequests()).toEqual([
      '/v2/flat/ParkingStation?limit=15&offset=0&language=en',
    ]);
    expect(text(w, '#dataset-table thead th')).toEqual([
      'Station name',
      'Station code',
      'Last 24 h',
      'Station coordinate',
      'Station metadata',
      'Station type',
      'Station origin',
      'Station active',
      'Parent name',
      'Detail',
    ]);
    expect(text(w, '#dataset-table tbody tr:first-child td')).toEqual([
      'P05 - Laurin',
      '105',
      '',
      '',
      '{"name_de":"Laurin","name_en":"Laurin","name_it":"Laurin","capacity":90,"free_limit":89,"netex_parking":{"type":"urbanParking","layout":"openSpace","charging":true,"reservation":"noReservations","surv',
      'ParkingStation',
      'skidata',
      'true',
      'P05 - Laurin',
      'DetailActions',
    ]);
    expect(w.findAll('#dataset-table tbody tr')).toHaveLength(2);
    expect(footer(w)).toBe('1 - 2 out of 927 are shown');
    await expectDom(w, 'timeseries-table');
  });
});

describe('the station detail', () => {
  it('renders the header, the categories and the main data of a parking station', async () => {
    const w = await open(
      '/catalog/distributions/parking-stations.inventory/records/105'
    );
    await settle(
      (w) =>
        w.text().includes('sname P05 - Laurin') &&
        !w.find('.animate-pulse').exists()
    );

    expect(headerControls(w)).toEqual({ ...recordHeader, language: false });
    expect(dataRequests()).toEqual([
      '/v2/flat/ParkingStation/*/latest?language=en&where=and(scode.eq.%22105%22)',
    ]);
    expect(text(w, 'h1,h2,h3,h4')).toEqual([
      'Main data',
      'General data',
      'Datastates',
      'Source and provenance',
    ]);
    expect(w.text()).toContain(
      'Main dataMetadataGPS DataTimeseriesParent station'
    );
    expect(w.text()).toContain(
      'sname P05 - Laurinscode 105stype ParkingStation'
    );
    await expectDom(w, 'timeseries-detail');
  });
});

describe('the site header', () => {
  const siteHeader = (w: VueWrapper) => w.findAll('header[data-odh-header]');

  it.each([
    ['a text page', '/about'],
    ['the table', '/catalog/distributions/accommodation.accommodations'],
    [
      'the detail',
      '/catalog/distributions/accommodation.accommodations/records/0D502BB9-5856-4D77-8C13-D2533602B2E7',
    ],
  ])(
    'frames %s full width, as the home page and discovery',
    async (_, path) => {
      const w = await open(path);
      await flushPromises();

      expect(siteHeader(w)).toHaveLength(1);
      const bar = siteHeader(w)[0].get('div');
      expect(bar.classes()).toEqual(expect.arrayContaining(['w-full', 'px-4']));
      expect(bar.classes().some((name) => /w-default|max-w-/.test(name))).toBe(
        false
      );
    }
  );

  it('is the same on the table and the detail', async () => {
    const headers: string[] = [];
    for (const path of [
      '/catalog/distributions/accommodation.accommodations',
      '/catalog/distributions/accommodation.accommodations/records/0D502BB9-5856-4D77-8C13-D2533602B2E7',
    ]) {
      const w = await open(path);
      await flushPromises();
      headers.push(siteHeader(w)[0].html());
      closePage();
    }
    expect(headers[1]).toBe(headers[0]);
    expect(headers[0]).toContain(en.header.sendRequest);
  });
});
