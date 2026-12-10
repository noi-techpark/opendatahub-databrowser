// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { createApp, defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DatasetPage } from '../../../../routes';
import { CatalogPage } from '../../../catalog/routeNames';
import { CatalogDataset } from '../../../catalog/types';
import { useHeaderCapabilities } from './headerCapabilities';

const api = vi.hoisted(() => ({
  fetchCatalogDataset: vi.fn(),
  fetchDataService: vi.fn(),
  fetchDataset: vi.fn(),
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

const page = defineComponent({ render: () => null });

const open = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/catalog/datasets/:catalogDatasetId',
        component: page,
        name: CatalogPage.TABLE,
      },
      {
        path: '/dataset/table/:domain/:pathSegments+',
        component: page,
        name: DatasetPage.TABLE,
      },
    ],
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
});
