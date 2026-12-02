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

const distribution = (
  id: string,
  datasetId: string,
  nature: 'static' | 'realtime',
  provider: string
) => ({
  id,
  datasetId,
  title: { en: `${id} title` },
  standard: {
    name: 'opendatahub-content',
    version: 'v1',
    entity: 'Accommodation',
  },
  mediaType: 'application/json',
  nature,
  lifecycle: 'supported' as const,
  providers: [{ name: provider, closed: false }],
  closed: false,
  accessURL: `https://example.org/${id}`,
  health: 'reachable' as const,
});

const dataset = (id: string, title: string, categories: string[]) => ({
  id,
  detail: { en: { title } },
  hasLanguage: ['en'],
  tags: [],
  standards: [],
  categories,
});

const options = buildDatasetOptions(
  [
    dataset('museums', 'Museums', ['tourism']),
    dataset('air', 'Air quality', ['environment']),
  ],
  [
    distribution('museums.pois', 'museums', 'static', 'Tourism Board'),
    distribution('air.a22', 'air', 'static', 'A22'),
    distribution('air.appa', 'air', 'static', 'APPA Bolzano'),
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

it('asks for data, in the look of the dataset search, with the categories to browse', async () => {
  const { page } = await mountPage();
  expect(page.get('h1').text()).toBe('Choose data');
  expect(page.get('[data-test="table-empty"]').text()).toContain(
    'No data chosen yet'
  );
  expect(
    page.findAll('[data-test="choose-categories"] h3').map((h) => h.text())
  ).toEqual(['Tourism', 'Environment']);
  expect(page.get('[data-test="choose-count"]').text()).toBe('2 datasets');
  expect(
    page.get('[data-test="view-switch-table"]').attributes('aria-current')
  ).toBe('page');
  page.unmount();
});

it('counts each facet value from the catalog lists and filters by it, in the address', async () => {
  const { page, router } = await mountPage();
  const a22 = page.get('[data-test="facet-provider-A22"]');
  expect(a22.text()).toContain('A22');
  expect(a22.text()).toContain('1');
  expect(page.get('[data-test="facet-nature-static"]').text()).toContain('2');
  await a22.get('input').setValue(true);
  await flushPromises();
  expect(router.currentRoute.value.query.prv).toEqual(['A22']);
  expect(
    page
      .findAll('[data-test^="choose-dataset-"]')
      .map((c) => c.attributes('data-test'))
  ).toEqual(['choose-dataset-air']);
  // The other values of the facet keep the count they would add
  expect(
    page.get('[data-test="facet-provider-Tourism Board"]').text()
  ).toContain('1');
  expect(page.get('[data-test="facet-nature-static"]').text()).toContain('1');
  page.unmount();
});

it('searches every word and marks it in the cards', async () => {
  const { page, router } = await mountPage();
  await router.replace('/catalog/distributions?q=air%20a22');
  await flushPromises();
  const cards = page.findAll('[data-test^="choose-dataset-"]');
  expect(cards).toHaveLength(1);
  expect(
    cards[0]
      .findAll('[data-test^="choose-distribution-"]')
      .map((c) => c.attributes('data-test'))
  ).toEqual(['choose-distribution-air.a22']);
  expect(
    cards[0].findAll('[data-test="highlight"]').map((m) => m.text())
  ).toContain('A22');
  page.unmount();
});

it('stages a distribution and opens its table from the bar', async () => {
  const { page, router } = await mountPage();
  expect(
    page.get('[data-test="choose-show"]').attributes('disabled')
  ).toBeDefined();
  await page.get('[data-test="choose-distribution-air.appa"]').trigger('click');
  expect(page.get('[data-test="choose-bar"]').text()).toContain(
    'air.appa title'
  );
  await page.get('[data-test="choose-show"]').trigger('click');
  await flushPromises();
  expect(router.currentRoute.value.fullPath).toBe(
    '/catalog/distributions/air.appa'
  );
  page.unmount();
});

it('puts the focus in its search', async () => {
  const { page } = await mountPage();
  expect(document.activeElement).toBe(
    page.get('[data-test="choose-search"] input').element
  );
  page.unmount();
});

it('pushes each chosen facet, so Back undoes it', async () => {
  const { page, router } = await mountPage();
  await page.get('[data-test="facet-provider-A22"] input').setValue(true);
  await flushPromises();
  expect(router.currentRoute.value.query.prv).toEqual(['A22']);
  router.back();
  await vi.waitFor(() =>
    expect(router.currentRoute.value.query.prv).toBeUndefined()
  );
  page.unmount();
});

it('opens a recent pick on Enter', async () => {
  localStorage.setItem(
    'databrowser.recentDistributions',
    JSON.stringify(['air.a22'])
  );
  const { page, router } = await mountPage();
  await page
    .get('[data-test="choose-recent"] button')
    .trigger('keydown', { key: 'Enter' });
  await flushPromises();
  expect(router.currentRoute.value.fullPath).toBe(
    '/catalog/distributions/air.a22'
  );
  localStorage.clear();
  page.unmount();
});
