// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import { useDownloadStore } from '@/domain/download/downloadStore';
import { router } from '@/routes';
import {
  closePage,
  headerButton,
  headerControls,
  openPage,
  settle,
  tableReady,
} from '../../../pages/__fixtures__/catalogPages';
import {
  catalog,
  http,
  RecordedCatalogDataset,
} from '../../../pages/__fixtures__/recordedHttp';

// The header of every viewer: which controls it shows, and what they bind.
// `feed` stands for a viewer without an API family, whose body has no
// DatasetConfig and binds only the search box.

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } =
    await import('../../../pages/__fixtures__/recordedHttp');
  actual.default.defaults.adapter = recordedAdapter(actual.AxiosError);
  return actual;
});

vi.mock('@/config/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/utils')>()),
  consoleUrl: 'https://console.opendatahub.com',
}));

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

vi.mock('../registry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../registry')>();
  const { defineComponent, h, ref } = await import('vue');
  const { provideBodyHeader } =
    await import('../../datasets/ui/header/bodyHeader');
  const FeedBody = defineComponent({
    setup() {
      const term = ref<string>();
      provideBodyHeader({ search: term });
      return () => h('p', { 'data-test': 'feed' }, term.value ?? 'no search');
    },
  });
  const feed: import('../../catalog/viewerContract').Viewer = {
    id: 'feed',
    body: { list: async () => FeedBody },
    props: {},
    ownsRecordNavigation: false,
    capabilities: {
      export: false,
      edit: false,
      languages: false,
      search: true,
      filters: false,
      columns: false,
      pin: true,
      charts: 'none',
      feed: true,
    },
  };
  return {
    ...actual,
    viewerTable: [
      ...actual.viewerTable,
      {
        standard: 'feed',
        nature: '*',
        entity: '*',
        mediaType: '*',
        viewer: feed,
      },
    ],
    // The lookup the setup file registered stays the one registered
    viewerLookup: Object.assign(actual.viewerLookup, {
      resolve: (catalogDataset: Parameters<typeof actual.resolveViewer>[0]) =>
        catalogDataset.standard.name === 'feed'
          ? { kind: 'viewer', viewer: feed }
          : actual.resolveViewer(catalogDataset),
    }),
  };
});

vi.setConfig({ testTimeout: 20000 });

const feedCatalogDataset: RecordedCatalogDataset = {
  ...catalog.datasets[0],
  id: 'events.feed',
  standard: { name: 'feed' },
  accessURL: 'https://feed.example.org/events',
};

const transitCatalogDataset: RecordedCatalogDataset = {
  ...catalog.datasets[0],
  id: 'sta-public-transport.gtfs-static',
  standard: { name: 'gtfs' },
  accessURL: 'https://transit.example.org/gtfs.zip',
};

const vehiclesCatalogDataset: RecordedCatalogDataset = {
  ...catalog.datasets[0],
  id: 'sta-public-transport.gtfs-rt-vehicle-positions-json',
  standard: { name: 'gtfs-rt', entity: 'VehiclePosition' },
  nature: 'realtime',
  accessURL: 'https://transit.example.org/vehicle-positions.json',
};

beforeEach(() => {
  http.reset();
  http.catalogDatasets = [
    ...catalog.datasets,
    feedCatalogDataset,
    transitCatalogDataset,
    vehiclesCatalogDataset,
  ];
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'debug').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(closePage);

const search = async (
  w: Awaited<ReturnType<typeof openPage>>,
  term: string
) => {
  const input = w.find('input#search-dataset');
  await input.setValue(term);
  await input.trigger('keypress', { key: 'Enter' });
  await flushPromises();
};

const downloadButton = (w: Awaited<ReturnType<typeof openPage>>) =>
  w
    .findAll('button')
    .find((b) =>
      b.text().includes(en.datasets.toolBox.exportDatasets.download.button)
    );

// The toolbox section and the downloads live in stores whose state outlives
// a page, so the export section may already be open and earlier downloads
// listed
const download = async (w: Awaited<ReturnType<typeof openPage>>) => {
  const before = useDownloadStore().downloads.length;
  if (downloadButton(w) == null) {
    await headerButton(w, 'Export')!.trigger('click');
    await flushPromises();
  }
  const [, json] = w.findAll('[role="switch"]');
  if (json.attributes('aria-checked') !== 'true') {
    await json.trigger('click');
  }
  await downloadButton(w)!.trigger('click');
  await flushPromises();
  return useDownloadStore()
    .downloads.slice(before)
    .map(({ url, format }) => [format, url]);
};

describe.each([
  {
    viewer: 'content',
    catalogDataset: 'accommodation.accommodations',
    languages: true,
    exports: [
      [
        'json',
        'https://tourism.api.opendatahub.com/v1/Accommodation?pagesize=1000000&pagenumber=1&language=en',
      ],
      [
        'csv',
        'https://tourism.api.opendatahub.com/v1/Accommodation?pagesize=1000000&pagenumber=1&language=en&format=csv',
      ],
    ],
  },
  {
    viewer: 'timeseries-stations',
    catalogDataset: 'parking-stations.inventory',
    languages: false,
    exports: [
      [
        'json',
        'https://mobility.api.opendatahub.com/v2/flat/ParkingStation?limit=1000000&offset=0&language=en',
      ],
    ],
  },
])(
  'the header of the $viewer viewer',
  ({ catalogDataset, languages, exports }) => {
    it('shows the controls of its capabilities', async () => {
      const w = await openPage(`/catalog/datasets/${catalogDataset}`);
      await settle(tableReady);
      expect(headerControls(w)).toEqual({
        search: 'enabled',
        filters: 'enabled',
        language: languages,
        view: true,
        attributes: true,
        export: true,
        actions: true,
      });
    });

    it('binds the search box to the searchfilter key of the table', async () => {
      const w = await openPage(`/catalog/datasets/${catalogDataset}`);
      await settle(tableReady);
      await search(w, 'Laurin');
      expect(router.currentRoute.value.query.searchfilter).toBe('Laurin');
    });

    it('marks the filters of the table', async () => {
      const filter =
        catalogDataset === 'accommodation.accommodations'
          ? 'rawfilter=eq(Active,true)'
          : 'where=sactive.eq.true';
      const w = await openPage(`/catalog/datasets/${catalogDataset}?${filter}`);
      await settle(tableReady);
      const filters = headerButton(w, en.datasets.header.filters)!;
      expect(filters.find('span.rounded-full').exists()).toBe(true);
    });

    it('exports every record of the table', async () => {
      const w = await openPage(`/catalog/datasets/${catalogDataset}`);
      await settle(tableReady);
      expect(await download(w)).toEqual(exports);
    });
  }
);

describe('the header of the timeseries-series viewer', () => {
  const open = async (query = '') => {
    const w = await openPage(
      `/catalog/datasets/parking-stations.latest${query}`
    );
    await settle(tableReady);
    return w;
  };

  it('shows the filters and the export, and no search or column choice', async () => {
    expect(headerControls(await open())).toEqual({
      search: 'absent',
      filters: 'enabled',
      language: false,
      view: false,
      attributes: false,
      export: true,
      actions: true,
    });
  });

  it('marks the filters of the series list, a legacy where among them', async () => {
    const w = await open('?where=sactive.eq.true');
    const filters = headerButton(w, en.datasets.header.filters)!;
    expect(filters.find('span.rounded-full').exists()).toBe(true);
  });

  it('exports every series the list filters', async () => {
    const w = await open('?where=sactive.eq.true&limit=50');
    expect(await download(w)).toEqual([
      [
        'json',
        'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/*/latest?where=sactive.eq.true&limit=-1',
      ],
    ]);
  });
});

describe('the pin to dashboard button', () => {
  const pin = (w: Awaited<ReturnType<typeof openPage>>) =>
    w.find('main header [data-test="pin-to-dashboard"]');

  it.each([
    ['a transit', 'sta-public-transport.gtfs-static'],
    ['a realtime', 'sta-public-transport.gtfs-rt-vehicle-positions-json'],
    ['a feed', 'events.feed'],
  ])('is on the list page of %s viewer', async (_, id) => {
    const w = await openPage(`/catalog/datasets/${id}`);
    await settle((w) => pin(w).exists());
    expect(pin(w).exists()).toBe(true);
  });

  it('is not on a record page, which the console cannot pin', async () => {
    const w = await openPage(
      '/catalog/datasets/accommodation.accommodations/records/0D502BB9-5856-4D77-8C13-D2533602B2E7'
    );
    await settle(
      (w) =>
        w.text().includes('General data') && !w.find('.animate-pulse').exists()
    );
    expect(pin(w).exists()).toBe(false);
  });

  it('is on the list page of the same viewer', async () => {
    const w = await openPage('/catalog/datasets/accommodation.accommodations');
    await settle(tableReady);
    expect(pin(w).exists()).toBe(true);
  });
});

describe('the header of a viewer without an API family', () => {
  it('shows only the controls of its capabilities', async () => {
    const w = await openPage('/catalog/datasets/events.feed');
    await settle((w) => w.find('[data-test="feed"]').exists());
    expect(headerControls(w)).toEqual({
      search: 'enabled',
      filters: 'absent',
      language: false,
      view: false,
      attributes: false,
      export: false,
      actions: true,
    });
  });

  it('binds the search box to the body', async () => {
    const w = await openPage('/catalog/datasets/events.feed');
    await settle((w) => w.find('[data-test="feed"]').exists());
    await search(w, 'concert');
    expect(w.find('[data-test="feed"]').text()).toBe('concert');
    expect(router.currentRoute.value.query.searchfilter).toBeUndefined();
  });
});
