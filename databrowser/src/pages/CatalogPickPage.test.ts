// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import { buildDatasetOptions } from '../domain/catalog/datasetOptions';
import { CatalogPage } from '../domain/catalog/routeNames';
import type { ViewRegistry } from '../domain/datasets/config/registry/types';
import type { DatasetConfig } from '../domain/datasets/config/types';
import { ChartsPageName } from '../domain/timeseries/chartsRoute';
import CatalogPickPage from './CatalogPickPage.vue';

const registry: ViewRegistry = {
  distributions: {},
  keys: { 'opendatahub-content/v1/Accommodation': {} as DatasetConfig },
  wildcards: {},
};

const options = buildDatasetOptions(
  [
    {
      id: 'museums',
      detail: { en: { title: 'Museums' } },
      hasLanguage: ['en'],
      tags: [],
      standards: [],
      categories: [],
    },
  ],
  [
    {
      id: 'museums.pois',
      datasetId: 'museums',
      title: { en: 'Museums' },
      standard: {
        name: 'opendatahub-content',
        version: 'v1',
        entity: 'Accommodation',
      },
      mediaType: 'application/json',
      nature: 'static',
      lifecycle: 'supported',
      providers: [],
      closed: false,
      accessURL: 'https://example.org/museums',
      health: 'reachable',
    },
  ],
  [],
  'en',
  'databrowser',
  registry
);

// Opening a distribution reads it ahead for its page
vi.mock('../domain/catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchDistribution: vi.fn(() => new Promise(() => {})),
}));

vi.mock('../domain/catalog/useDatasetOptions', () => ({
  useDatasetOptions: () => ({
    options: ref(options),
    isLoading: ref(false),
    error: ref(undefined),
  }),
}));

const mountPage = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'Home', component: { render: () => null } },
      {
        path: '/charts',
        name: ChartsPageName,
        component: { render: () => null },
      },
      {
        path: '/catalog/distributions',
        name: CatalogPage.PICK,
        component: CatalogPickPage,
      },
      {
        path: '/catalog/distributions/:distributionId',
        name: CatalogPage.TABLE,
        component: { render: () => null },
      },
    ],
  });
  await router.push('/catalog/distributions');
  const page = mount(CatalogPickPage, {
    attachTo: document.body,
    global: {
      plugins: [
        router,
        createPinia(),
        [VueQueryPlugin, { queryClient: new QueryClient() }],
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
      stubs: { AppLayout: { template: '<div><slot /></div>' } },
    },
  });
  await flushPromises();
  return { page, router };
};

it('asks for a distribution, with the search of the picker in focus', async () => {
  const { page } = await mountPage();
  expect(page.get('[data-test="table-empty"]').text()).toContain(
    'No distribution chosen yet'
  );
  expect(document.activeElement).toBe(
    page.get('[data-test="dataset-picker-search"]').element
  );
  expect(
    page.get('[data-test="view-switch-table"]').attributes('aria-current')
  ).toBe('page');
  page.unmount();
});

it('opens the table of the distribution chosen', async () => {
  const { page, router } = await mountPage();
  await page.get('[data-test="dataset-option-museums"]').trigger('click');
  await flushPromises();
  expect(router.currentRoute.value.fullPath).toBe(
    '/catalog/distributions/museums.pois'
  );
  page.unmount();
});
