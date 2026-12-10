// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { createApp, defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { router as appRouter } from '../../../../routes';
import { CatalogDataset } from '../../../catalog/types';
import { useHeaderCapabilities } from './headerCapabilities';

const api = vi.hoisted(() => ({
  fetchCatalogDataset: vi.fn(),
  fetchDataService: vi.fn(),
  fetchCollection: vi.fn(),
  fetchDataset: vi.fn(),
  loadCatalogDatasetSummaries: vi.fn(),
}));

vi.mock('../../../catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../catalog/catalogApi')>()),
  ...api,
}));

const series: CatalogDataset = {
  id: 'parking-stations.latest',
  collectionId: 'parking-stations',
  detail: { en: { title: 'Parking' } },
  hasLanguage: ['en'],
  providers: [],
  standard: {
    name: 'opendatahub-timeseries',
    version: 'v2',
    entity: 'ParkingStation',
  },
  mediaType: 'application/json',
  nature: 'realtime',
  lifecycle: 'supported',
  accessURL: 'https://mobility.api.opendatahub.com/v2/flat/ParkingStation',
};

const content: CatalogDataset = {
  ...series,
  id: 'accommodation.accommodations',
  collectionId: 'accommodation',
  standard: {
    name: 'opendatahub-content',
    version: 'v1',
    entity: 'Accommodation',
  },
  nature: 'static',
  accessURL: 'https://tourism.api.opendatahub.com/v1/Accommodation',
};

const page = defineComponent({ render: () => null });

const open = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: appRouter.getRoutes().map(({ path, name, meta }) => ({
      path,
      name,
      meta,
      component: page,
    })),
  });
  const app = createApp({ render: () => null })
    .use(createPinia())
    .use(router)
    .use(VueQueryPlugin, {
      queryClient: new QueryClient({
        defaultOptions: { queries: { retry: false } },
      }),
    });
  await router.push(path);
  return app.runWithContext(() => useHeaderCapabilities());
};

const tableControls = {
  export: true,
  edit: false,
  search: true,
  filters: true,
  columns: true,
};

beforeEach(() => {
  vi.resetAllMocks();
  api.fetchCatalogDataset.mockResolvedValue(series);
  api.loadCatalogDatasetSummaries.mockResolvedValue([]);
});

describe('useHeaderCapabilities', () => {
  it('takes the capabilities of the viewer of the dataset', async () => {
    const capabilities = await open(
      '/catalog/datasets/parking-stations.latest'
    );
    await vi.waitFor(() => expect(capabilities.value.search).toBe(false));
    expect(capabilities.value).toMatchObject({ filters: true, columns: false });
  });

  it.each([
    ['tourism', true],
    ['mobility', false],
  ])(
    'gives a %s path route the capabilities of its family',
    async (domain, languages) => {
      const capabilities = await open(`/dataset/table/${domain}/v1/Anything`);
      expect(capabilities.value).toMatchObject({
        ...tableControls,
        pin: true,
        languages,
        ...(domain === 'tourism' ? { edit: true } : {}),
      });
    }
  );

  it('offers the table controls, without the pin, until the viewer is known', async () => {
    api.fetchCatalogDataset.mockReturnValue(new Promise(() => undefined));
    const capabilities = await open(
      '/catalog/datasets/parking-stations.latest'
    );
    expect(capabilities.value).toEqual({
      ...tableControls,
      languages: false,
      pin: false,
    });
  });

  it('offers the pin on the list pages', async () => {
    api.fetchCatalogDataset.mockResolvedValue(content);
    const capabilities = await open(`/catalog/datasets/${content.id}`);
    await vi.waitFor(() => expect(capabilities.value.languages).toBe(true));
    expect(capabilities.value.pin).toBe(true);
  });

  it.each([
    ['a record', `/catalog/datasets/${content.id}/records/1`],
    [
      'edit',
      `/dataset/edit/tourism/v1/Accommodation/1?catalogDatasetId=${content.id}`,
    ],
    [
      'raw',
      `/dataset/raw/tourism/v1/Accommodation/1?catalogDatasetId=${content.id}`,
    ],
    [
      'new',
      `/dataset/new/tourism/v1/Accommodation?catalogDatasetId=${content.id}`,
    ],
  ])('offers no pin on %s page of a dataset', async (_, path) => {
    api.fetchCatalogDataset.mockResolvedValue(content);
    const capabilities = await open(path);
    await vi.waitFor(() => expect(capabilities.value.languages).toBe(true));
    expect(capabilities.value.pin).toBe(false);
  });

  it.each([
    ['detail', '/dataset/detail/tourism/v1/Accommodation/1'],
    ['edit', '/dataset/edit/tourism/v1/Accommodation/1'],
    ['raw', '/dataset/raw/tourism/v1/Accommodation/1'],
    ['new', '/dataset/new/tourism/v1/Accommodation'],
  ])(
    'offers no pin on a legacy %s page no dataset matched',
    async (_, path) => {
      const capabilities = await open(path);
      expect(capabilities.value).toMatchObject({ languages: true, pin: false });
    }
  );
});
