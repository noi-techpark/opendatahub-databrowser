// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, expect, it } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import { CatalogPage } from '../../catalog/routeNames';
import type { DatasetSummary, DistributionSummary } from '../../catalog/types';
import datasets from '../__fixtures__/datasets.json';
import distributions from '../__fixtures__/distributions.json';
import mapDatasets from '../__fixtures__/map-datasets.json';
import mapDistributions from '../__fixtures__/map-distributions.json';
import HomeRail from './HomeRail.vue';

const allDatasets = [
  ...datasets.items,
  ...mapDatasets.items,
  { ...datasets.items[0], id: 'no-map', preview: undefined },
] as DatasetSummary[];

const allDistributions = [
  ...distributions.items,
  ...mapDistributions.items,
] as DistributionSummary[];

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
        path: '/catalog/distributions/:distributionId',
        name: CatalogPage.TABLE,
        component: { render: () => null },
      },
    ],
  });
  return mount(HomeRail, {
    attachTo: document.body,
    props: {
      datasets: allDatasets,
      distributions: allDistributions,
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

const datasetIds = (wrapper: ReturnType<typeof mountRail>) =>
  wrapper
    .findAll('[data-test^="home-dataset-"]')
    .map((node) => node.attributes('data-test')!.replace('home-dataset-', ''));

it('lists only the datasets that have something to map', () => {
  expect(datasetIds(mountRail())).not.toContain('no-map');
  expect(datasetIds(mountRail())).toContain('parking-stations');
});

it('narrows the list to the chosen category', () => {
  const ids = datasetIds(mountRail({ category: 'mobility' }));
  expect(ids).toEqual(['parking-stations', 'sta-public-transport']);
});

it('offers every category of the listed datasets', async () => {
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

it('shows a partly enabled dataset as on, with how many are on the map', () => {
  const rail = mountRail({ enabled: [parking[1]] });
  const toggle = rail.find(
    '[data-test="home-toggle-dataset-parking-stations"]'
  );
  expect(toggle.attributes('aria-checked')).toBe('true');
  expect(
    rail.find('[data-test="home-dataset-parking-stations"]').text()
  ).toContain('1 on the map');
});

it('turns a partly enabled dataset off with its switch', async () => {
  const rail = mountRail({ enabled: [parking[1], 'other'] });
  await rail
    .find('[data-test="home-toggle-dataset-parking-stations"]')
    .trigger('click');
  expect(rail.emitted('update:enabled')).toEqual([[new Set(['other'])]]);
});

it('turns every mappable distribution of a dataset on with its switch', async () => {
  const rail = mountRail();
  await rail
    .find('[data-test="home-toggle-dataset-parking-stations"]')
    .trigger('click');
  expect(rail.emitted('update:enabled')).toEqual([[new Set(parking)]]);
});

it('opens a dataset to list its distributions', async () => {
  const rail = mountRail({ open: ['parking-stations'] });
  const expand = rail.find('[data-test="home-expand-parking-stations"]');
  expect(expand.attributes('aria-expanded')).toBe('true');
  expect(
    rail
      .find('[data-test="home-distribution-parking-stations.inventory"]')
      .isVisible()
  ).toBe(true);
  await expand.trigger('click');
  expect(rail.emitted('update:open')).toEqual([[[]]]);
});

it('keeps a closed dataset folded', async () => {
  const rail = mountRail();
  const expand = rail.find('[data-test="home-expand-parking-stations"]');
  expect(expand.attributes('aria-expanded')).toBe('false');
  expect(
    rail
      .find('[data-test="home-distribution-parking-stations.inventory"]')
      .isVisible()
  ).toBe(false);
  await expand.trigger('click');
  expect(rail.emitted('update:open')).toEqual([[['parking-stations']]]);
});

it('switches one distribution on and tags a live feed', async () => {
  const rail = mountRail({ open: ['sta-public-transport'] });
  const row = rail.find(
    '[data-test="home-distribution-sta-public-transport.siri-vm"]'
  );
  expect(row.text()).toContain('Live');
  await row.find('[role="switch"]').trigger('click');
  expect(rail.emitted('update:enabled')).toEqual([
    [new Set(['sta-public-transport.siri-vm'])],
  ]);
});

it('links each distribution to its page', () => {
  const rail = mountRail({ open: ['parking-stations'] });
  const link = rail
    .find('[data-test="home-distribution-parking-stations.inventory"]')
    .find('a');
  expect(link.attributes('href')).toBe(
    '/catalog/distributions/parking-stations.inventory'
  );
});
