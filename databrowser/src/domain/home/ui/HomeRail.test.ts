// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { whenTourStepsPresent } from 'opendatahub-vue-design/tour-testing';
import en from '@/locales/en.json';
import { whatsNew } from '../../tour/whatsNew';
import { CatalogPage } from '../../catalog/routeNames';
import type {
  CollectionSummary,
  CatalogDatasetSummary,
} from '../../catalog/types';
import collections from '../__fixtures__/collections.json';
import catalogDatasets from '../__fixtures__/datasets.json';
import mapCollections from '../__fixtures__/map-collections.json';
import mapCatalogDatasets from '../__fixtures__/map-datasets.json';
import HomeRail from './HomeRail.vue';

const allCollections = [
  ...collections.items,
  ...mapCollections.items,
  { ...collections.items[0], id: 'no-map', preview: undefined },
] as CollectionSummary[];

const allCatalogDatasets = [
  ...catalogDatasets.items,
  ...mapCatalogDatasets.items,
] as CatalogDatasetSummary[];

enableAutoUnmount(afterEach);

const parking = [
  'parking-stations.facilities-inventory',
  'parking-stations.inventory',
];

function mountRail(
  props: { enabled?: string[]; category?: string; open?: string[] } = {}
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/catalog/datasets/:catalogDatasetId',
        name: CatalogPage.TABLE,
        component: { render: () => null },
      },
    ],
  });
  return mount(HomeRail, {
    attachTo: document.body,
    props: {
      collections: allCollections,
      catalogDatasets: allCatalogDatasets,
      enabled: new Set(props.enabled ?? []),
      liveIds: new Set(['sta-public-transport.siri-vm']),
      colors: {},
      language: 'en',
      category: props.category ?? '',
      open: props.open ?? [],
    },
    global: {
      plugins: [
        router,
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
      stubs: { teleport: true },
    },
  });
}

const collectionIds = (wrapper: ReturnType<typeof mountRail>) =>
  wrapper
    .findAll('[data-test^="home-collection-"]')
    .map((node) =>
      node.attributes('data-test')!.replace('home-collection-', '')
    );

it('lists only the collections that have something to map', () => {
  expect(collectionIds(mountRail())).not.toContain('no-map');
  expect(collectionIds(mountRail())).toContain('parking-stations');
});

it('narrows the list to the chosen category', () => {
  const ids = collectionIds(mountRail({ category: 'mobility' }));
  expect(ids).toEqual(['parking-stations', 'sta-public-transport']);
});

it('offers every category of the listed collections', async () => {
  const rail = mountRail();
  await rail.find('button[id]').trigger('click');
  await flushPromises();
  const options = rail
    .findAll('[role="option"]')
    .map((option) => option.text());
  expect(options).toEqual([
    'All categories',
    'Environment',
    'Mobility',
    'Tourism',
  ]);
});

it('chooses a category from the select', async () => {
  const rail = mountRail();
  await rail.find('button[id]').trigger('click');
  await flushPromises();
  const mobility = rail
    .findAll('[role="option"]')
    .find((option) => option.text() === 'Mobility')!;
  await mobility.trigger('click');
  expect(rail.emitted('update:category')).toEqual([['mobility']]);
});

it('shows a partly enabled collection as on, with how many are on the map', () => {
  const rail = mountRail({ enabled: [parking[1]] });
  const toggle = rail.find(
    '[data-test="home-toggle-collection-parking-stations"]'
  );
  expect(toggle.attributes('aria-checked')).toBe('true');
  expect(
    rail.find('[data-test="home-collection-parking-stations"]').text()
  ).toContain('1 on the map');
});

it('turns a partly enabled collection off with its switch', async () => {
  const rail = mountRail({ enabled: [parking[1], 'other'] });
  await rail
    .find('[data-test="home-toggle-collection-parking-stations"]')
    .trigger('click');
  expect(rail.emitted('update:enabled')).toEqual([[new Set(['other'])]]);
});

it('turns every mappable dataset of a collection on with its switch', async () => {
  const rail = mountRail();
  await rail
    .find('[data-test="home-toggle-collection-parking-stations"]')
    .trigger('click');
  expect(rail.emitted('update:enabled')).toEqual([[new Set(parking)]]);
});

it('opens a collection to list its datasets', async () => {
  const rail = mountRail({ open: ['parking-stations'] });
  const expand = rail.find('[data-test="home-expand-parking-stations"]');
  expect(expand.attributes('aria-expanded')).toBe('true');
  expect(
    rail
      .find('[data-test="home-catalog-dataset-parking-stations.inventory"]')
      .isVisible()
  ).toBe(true);
  await expand.trigger('click');
  expect(rail.emitted('update:open')).toEqual([[[]]]);
});

it('keeps a closed collection folded', async () => {
  const rail = mountRail();
  const expand = rail.find('[data-test="home-expand-parking-stations"]');
  expect(expand.attributes('aria-expanded')).toBe('false');
  expect(
    rail
      .find('[data-test="home-catalog-dataset-parking-stations.inventory"]')
      .isVisible()
  ).toBe(false);
  await expand.trigger('click');
  expect(rail.emitted('update:open')).toEqual([[['parking-stations']]]);
});

it('switches one dataset on and tags a live feed', async () => {
  const rail = mountRail({ open: ['sta-public-transport'] });
  const row = rail.find(
    '[data-test="home-catalog-dataset-sta-public-transport.siri-vm"]'
  );
  expect(row.text()).toContain('Live');
  await row.find('[role="switch"]').trigger('click');
  expect(rail.emitted('update:enabled')).toEqual([
    [new Set(['sta-public-transport.siri-vm'])],
  ]);
});

it('links each dataset to its page', () => {
  const rail = mountRail({ open: ['parking-stations'] });
  const link = rail
    .find('[data-test="home-catalog-dataset-parking-stations.inventory"]')
    .find('a');
  expect(link.attributes('href')).toBe(
    '/catalog/datasets/parking-stations.inventory'
  );
});

const staIds = mapCatalogDatasets.items
  .filter((d) => d.collectionId === 'sta-public-transport')
  .map((d) => d.id);

it('lists every dataset of a collection, with and without a switch', () => {
  const rail = mountRail({ open: ['sta-public-transport'] });
  const rows = rail
    .findAll('[data-test^="home-catalog-dataset-sta-public-transport."]')
    .map((row) =>
      row.attributes('data-test')!.replace('home-catalog-dataset-', '')
    );
  expect(rows.sort()).toEqual([...staIds].sort());

  const notDrawn = rail.get(
    '[data-test="home-catalog-dataset-sta-public-transport.siri-et"]'
  );
  expect(notDrawn.find('[role="switch"]').exists()).toBe(false);
  expect(notDrawn.get('[data-test="home-not-on-map"]').text()).toBe(
    'Not on the map'
  );
  expect(notDrawn.get('a').attributes('href')).toBe(
    '/catalog/datasets/sta-public-transport.siri-et'
  );

  const live = rail.get(
    '[data-test="home-catalog-dataset-sta-public-transport.siri-vm"]'
  );
  expect(live.find('[role="switch"]').exists()).toBe(true);
  expect(live.find('[data-test="home-not-on-map"]').exists()).toBe(false);
});

it('counts all datasets and those on the map', () => {
  const count = (enabled: string[]) =>
    mountRail({ enabled })
      .get('[data-test="home-collection-sta-public-transport"]')
      .text();
  expect(count([])).toContain(`${staIds.length} datasets · 0 on the map`);
  expect(count(['sta-public-transport.siri-vm'])).toContain(
    `${staIds.length} datasets · 1 on the map`
  );
});

it('lets the collection switch turn on only what the map draws', async () => {
  const rail = mountRail();
  await rail
    .find('[data-test="home-toggle-collection-sta-public-transport"]')
    .trigger('click');
  const [[next]] = rail.emitted('update:enabled') as [[Set<string>]];
  expect(next.has('sta-public-transport.siri-et')).toBe(false);
  expect(next.has('sta-public-transport.siri-vm')).toBe(true);
});

it('scrolls to a revealed collection, opens it and marks it', async () => {
  const rail = mountRail();
  const list = rail.get<HTMLElement>('[data-test="home-rail"] > ul');
  const row = rail.get<HTMLElement>(
    '[data-test="home-collection-sta-public-transport"]'
  );
  row.element.getBoundingClientRect = () =>
    ({ top: 700, height: 60, bottom: 760 }) as DOMRect;
  await rail.setProps({ reveal: { collectionId: 'sta-public-transport' } });
  await flushPromises();

  expect(rail.emitted('update:open')).toEqual([[['sta-public-transport']]]);
  expect(list.element.scrollTop).toBe(700);
  expect(row.find('[data-revealed]').exists()).toBe(true);
});

it('marks a revealed dataset and scrolls it to the middle', async () => {
  const rail = mountRail({ open: ['sta-public-transport'] });
  const list = rail.get<HTMLElement>('[data-test="home-rail"] > ul');
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
  const row = rail.get<HTMLElement>(
    '[data-test="home-catalog-dataset-sta-public-transport.siri-et"]'
  );
  row.element.getBoundingClientRect = () =>
    ({ top: 900, height: 80, bottom: 980 }) as DOMRect;
  await rail.setProps({
    reveal: {
      collectionId: 'sta-public-transport',
      catalogDatasetId: 'sta-public-transport.siri-et',
    },
  });
  await flushPromises();

  expect(list.element.scrollTop).toBe(840);
  expect(row.attributes('data-revealed')).toBe('true');
  expect(rail.emitted('update:open')).toBeUndefined();
});

it("renders the targets of the What's new tour", async () => {
  mountRail();
  await whenTourStepsPresent(whatsNew, [
    'home-category-all',
    'home-layer-accommodation',
    'home-layer-transit',
  ]);
});
