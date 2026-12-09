// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { beforeEach, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import { buildCollectionOptions } from '../domain/catalog/collectionOptions';
import { CatalogPage } from '../domain/catalog/routeNames';
import type { ViewRegistry } from '../domain/datasets/config/registry/types';
import type { DatasetConfig } from '../domain/datasets/config/types';
import { ChartsPageName } from '../domain/timeseries/chartsRoute';
import CollectionPicker from '../domain/catalog/ui/CollectionPicker.vue';
import CollectionTree from '../domain/catalog/ui/CollectionTree.vue';
import { whenTourStepsPresent } from 'opendatahub-vue-design/tour-testing';
import { whatsNew } from '../domain/tour/whatsNew';
import CatalogPickPage from './CatalogPickPage.vue';

const registry: ViewRegistry = {
  catalogDatasets: {},
  keys: { 'opendatahub-content/v1/Accommodation': {} as DatasetConfig },
  wildcards: {},
};

const catalogDataset = (
  id: string,
  collectionId: string,
  nature: 'static' | 'realtime',
  provider: string,
  // An entity without a view of the databrowser makes it one it cannot open
  entity = 'Accommodation'
) => ({
  id,
  collectionId,
  title: { en: `${id} title` },
  standard: {
    name: 'opendatahub-content',
    version: 'v1',
    entity,
  },
  mediaType: 'application/json',
  nature,
  lifecycle: 'supported' as const,
  providers: [{ provider: { name: provider }, closed: false }],
  closed: false,
  accessURL: `https://example.org/${id}`,
  health: 'reachable' as const,
});

const collection = (id: string, title: string, categories: string[]) => ({
  id,
  detail: { en: { title } },
  hasLanguage: ['en'],
  tags: [],
  standards: [],
  categories,
});

const options = buildCollectionOptions(
  [
    collection('museums', 'Museums', ['tourism']),
    collection('air', 'Air quality', ['environment']),
  ],
  [
    catalogDataset('museums.pois', 'museums', 'static', 'Tourism Board'),
    catalogDataset('air.a22', 'air', 'static', 'A22'),
    catalogDataset('air.appa', 'air', 'static', 'APPA Bolzano'),
    catalogDataset('air.history', 'air', 'static', 'APPA Bolzano', 'Unknown'),
  ],
  [],
  'en',
  'databrowser',
  registry
);

// Opening a dataset reads it ahead for its page
vi.mock('../domain/catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchCatalogDataset: vi.fn(() => new Promise(() => {})),
}));

vi.mock('../domain/catalog/useCollectionOptions', () => ({
  useCollectionOptions: () => ({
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
        path: '/catalog/datasets',
        name: CatalogPage.PICK,
        component: CatalogPickPage,
      },
      {
        path: '/catalog/datasets/:catalogDatasetId',
        name: CatalogPage.TABLE,
        component: { render: () => null },
      },
    ],
  });
  await router.push('/catalog/datasets');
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

beforeEach(() => localStorage.clear());

type Page = Awaited<ReturnType<typeof mountPage>>['page'];

const listed = (page: Page) =>
  page
    .findAll('[data-test^="collection-option-"]')
    .map((row) => row.attributes('data-test'));

const searchField = (page: Page) =>
  page.get('[data-test="collection-picker-search"]');

const key = async (page: Page, name: string) => {
  await searchField(page).trigger('keydown', { key: name });
  await flushPromises();
};

it('asks for data with the selector of the table header, open on the page', async () => {
  const { page } = await mountPage();
  expect(page.get('h1').text()).toBe('Choose data');
  expect(page.get('[data-test="table-empty"]').text()).toContain(
    'No data chosen yet'
  );
  expect(page.findComponent(CollectionPicker).exists()).toBe(true);
  expect(page.findComponent(CollectionTree).exists()).toBe(true);
  expect(listed(page)).toEqual([
    'collection-option-air',
    'collection-option-museums',
  ]);
  expect(page.get('[data-test="picker-count"]').text()).toBe('2 collections');
  expect(page.find('[data-test^="choose-collection-"]').exists()).toBe(false);
  expect(
    page.get('[data-test="view-switch-table"]').attributes('aria-current')
  ).toBe('page');
  page.unmount();
});

it('counts each facet value from the catalog lists and narrows the tree by it, in the address', async () => {
  const { page, router } = await mountPage();
  const a22 = page.get('[data-test="facet-provider-A22"]');
  expect(a22.text()).toContain('A22');
  expect(a22.text()).toContain('1');
  expect(page.get('[data-test="facet-nature-static"]').text()).toContain('2');
  await a22.get('input').setValue(true);
  await flushPromises();
  expect(router.currentRoute.value.query.prv).toEqual(['A22']);
  // The collection keeps only the dataset of A22, still a group of it
  expect(listed(page)).toEqual(['collection-option-air']);
  const group = page.get('[data-test="collection-option-air"]');
  expect(group.attributes('aria-expanded')).toBe('false');
  expect(group.get('[data-test="picker-group-count"]').text()).toBe('1');
  await group.get('[data-test="picker-group-header"]').trigger('click');
  expect(
    group
      .findAll('[data-test^="catalog-dataset-option-"]')
      .map((row) => row.attributes('data-test'))
  ).toEqual(['catalog-dataset-option-air.a22']);
  // The other values of the facet keep the count they would add
  expect(
    page.get('[data-test="facet-provider-Tourism Board"]').text()
  ).toContain('1');
  expect(page.get('[data-test="facet-nature-static"]').text()).toContain('1');
  page.unmount();
});

it("searches the collections the facets leave by the selector's rules, and counts under the search", async () => {
  const { page, router } = await mountPage();
  await page
    .get('[data-test="facet-category-environment"] input')
    .setValue(true);
  await flushPromises();
  await searchField(page).setValue('appa');
  await flushPromises();
  expect(router.currentRoute.value.query).toEqual({
    cat: ['environment'],
    q: 'appa',
  });
  expect(listed(page)).toEqual(['collection-option-air']);
  const group = page.get('[data-test="collection-option-air"]');
  expect(group.attributes('aria-expanded')).toBe('true');
  expect(
    group
      .findAll('[data-test^="catalog-dataset-option-"]')
      .map((row) => row.attributes('data-test'))
  ).toEqual(['catalog-dataset-option-air.appa']);
  expect(group.findAll('[data-test="highlight"]').map((m) => m.text())).toEqual(
    ['appa']
  );
  expect(page.get('[data-test="facet-provider-A22"]').text()).toContain('0');
  expect(
    page.get('[data-test="facet-provider-APPA Bolzano"]').text()
  ).toContain('1');
  page.unmount();
});

it('opens the table of a dataset chosen in the tree', async () => {
  const { page, router } = await mountPage();
  await page
    .get(
      '[data-test="collection-option-air"] [data-test="picker-group-header"]'
    )
    .trigger('click');
  await page
    .get('[data-test="catalog-dataset-option-air.appa"]')
    .trigger('click');
  await flushPromises();
  expect(router.currentRoute.value.fullPath).toBe('/catalog/datasets/air.appa');
  page.unmount();
});

it('opens a found dataset with the keys, from the search', async () => {
  const { page, router } = await mountPage();
  await searchField(page).setValue('museums');
  await flushPromises();
  // The search opens the group of the one dataset: its header, then it
  await key(page, 'ArrowDown');
  await key(page, 'ArrowDown');
  await key(page, 'Enter');
  expect(router.currentRoute.value.fullPath).toBe(
    '/catalog/datasets/museums.pois'
  );
  page.unmount();
});

it('shows a dataset it cannot open as the header selector does', async () => {
  const { page } = await mountPage();
  await page
    .get(
      '[data-test="collection-option-air"] [data-test="picker-group-header"]'
    )
    .trigger('click');
  const row = page.get('[data-test="catalog-dataset-disabled-air.history"]');
  expect(row.attributes('aria-disabled')).toBe('true');
  expect(row.text()).toContain('Open in the catalog');
  page.unmount();
});

it('puts the focus in its search', async () => {
  const { page } = await mountPage();
  expect(document.activeElement).toBe(searchField(page).element);
  page.unmount();
});

it('keeps the search in the address without a step per letter, and follows the address back', async () => {
  const { page, router } = await mountPage();
  await router.push('/catalog/datasets?q=museums');
  await flushPromises();
  expect((searchField(page).element as HTMLInputElement).value).toBe('museums');
  expect(listed(page)).toEqual(['collection-option-museums']);
  await searchField(page).setValue('a');
  await flushPromises();
  await searchField(page).setValue('air');
  await flushPromises();
  expect(router.currentRoute.value.query.q).toBe('air');
  router.back();
  await vi.waitFor(() =>
    expect(router.currentRoute.value.query.q).toBeUndefined()
  );
  expect((searchField(page).element as HTMLInputElement).value).toBe('');
  page.unmount();
});
it('keeps the keys it does not own, such as a guided tour, through its search and facets', async () => {
  const { page, router } = await mountPage();
  await router.push('/catalog/datasets?tour=whats-new&step=picker-search-sbb');
  await flushPromises();
  await searchField(page).setValue('air');
  await flushPromises();
  await page.get('[data-test="facet-provider-A22"] input').setValue(true);
  await flushPromises();
  expect(router.currentRoute.value.query).toEqual({
    tour: 'whats-new',
    step: 'picker-search-sbb',
    q: 'air',
    prv: ['A22'],
  });
  page.unmount();
});

it("renders the targets of the What's new tour on the picker", async () => {
  const { page } = await mountPage();
  await whenTourStepsPresent(whatsNew, [
    'picker-search-sbb',
    'picker-search-vehicle',
  ]);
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

it('lists the recent picks the facets keep, and opens one on Enter', async () => {
  localStorage.setItem(
    'databrowser.recentDatasets',
    JSON.stringify(['museums.pois', 'air.a22'])
  );
  const { page, router } = await mountPage();
  const recent = () =>
    page
      .findAll(
        '[data-test="picker-recent"] [data-test^="catalog-dataset-option-"]'
      )
      .map((row) => row.attributes('data-test'));
  expect(recent()).toEqual([
    'catalog-dataset-option-museums.pois',
    'catalog-dataset-option-air.a22',
  ]);
  await page.get('[data-test="facet-provider-A22"] input').setValue(true);
  await flushPromises();
  expect(recent()).toEqual(['catalog-dataset-option-air.a22']);
  await key(page, 'ArrowDown');
  await key(page, 'ArrowDown');
  await key(page, 'Enter');
  expect(router.currentRoute.value.fullPath).toBe('/catalog/datasets/air.a22');
  page.unmount();
});
