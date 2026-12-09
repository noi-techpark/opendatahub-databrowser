// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { whenTourStepsPresent } from 'opendatahub-vue-design/tour-testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Router } from 'vue-router';
import entries103 from '@/domain/home/__fixtures__/entries-103.json';
import {
  homePlugins,
  homeRouter,
  mapViewStub,
} from '@/domain/home/__fixtures__/homeHarness';
import type { Entry } from '@/domain/home/search';
import HomeSearch from '@/domain/home/ui/HomeSearch.vue';
import ViewSwitch from '@/domain/home/ui/ViewSwitch.vue';
import { narrowScreen } from '@/domain/home/useNarrowScreen';
import gtfs from '@/domain/live/__fixtures__/gtfs.json';
import { whatsNew } from '@/domain/tour/whatsNew';
import HomePage from './HomePage.vue';

vi.mock('@/designSystem/map', async () => ({
  MapView: (await import('@/domain/home/__fixtures__/homeHarness')).mapViewStub,
}));

vi.mock('opendatahub-vue-design/map', async (importOriginal) => ({
  ...(await importOriginal<typeof import('opendatahub-vue-design/map')>()),
  MapLayerFilters: (await import('@/domain/home/__fixtures__/homeHarness'))
    .layerFiltersStub,
}));

vi.mock('@/domain/catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/domain/catalog/catalogApi')>()),
  catalogGet: async () => entries103,
  fetchCollection: async () => ({}),
}));

const vehicles = 'sta-public-transport.gtfs-rt-vehicle-positions-json';

// A media query list whose answer the test changes
const screen = Object.assign(new EventTarget(), {
  matches: false,
  media: narrowScreen,
});

const resize = (narrow: boolean) => {
  screen.matches = narrow;
  screen.dispatchEvent(Object.assign(new Event('change'), { matches: narrow }));
};

enableAutoUnmount(afterEach);

beforeEach(() => {
  screen.matches = false;
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) =>
      query === narrowScreen
        ? screen
        : Object.assign(new EventTarget(), { matches: false, media: query })
    )
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(gtfs))))
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openHome(query = '') {
  const router: Router = await homeRouter(query);
  const page = mount(HomePage, {
    attachTo: document.body,
    global: {
      plugins: homePlugins(router),
      stubs: { teleport: true },
    },
  });
  await flushPromises();
  const search = () => page.findComponent(HomeSearch);
  // Past the 250 ms debounce of a replaced parameter
  const settled = async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await flushPromises();
    return router.currentRoute.value;
  };

  return { page, router, search, settled };
}

it('is framed by the full-width site header of the other pages, below which the map fills the window', async () => {
  const { page } = await openHome();
  const header = page.get('header[data-odh-header]');
  expect(header.get('div').classes()).toEqual(
    expect.arrayContaining(['w-full', 'px-4'])
  );
  expect(header.text()).toContain('Send a request');
  expect(page.classes()).toContain('h-dvh');
});

it('puts the Map | Charts switch on the map side', async () => {
  const { page } = await openHome();
  expect(page.findComponent(ViewSwitch).props('current')).toBe('map');
});

it('keeps the search text in the link', async () => {
  const { search, settled } = await openHome('?q=park');
  expect(search().props('modelValue')).toBe('park');
  search().vm.$emit('update:modelValue', 'bus ');
  expect((await settled()).query.q).toBe('bus ');
});

it('selects an entry chosen in the search', async () => {
  const { search, settled } = await openHome();
  search().vm.$emit('select-entry', entries103.items[0] as Entry);
  expect((await settled()).query.sel).toBe('parking-stations.inventory:103');
});

it('opens a collection chosen in the search in the rail', async () => {
  const { search, settled } = await openHome('?category=tourism');
  search().vm.$emit('open-collection', 'parking-stations');
  expect((await settled()).query).toMatchObject({
    category: 'mobility',
    open: 'parking-stations',
  });
});

it('follows a location the search resolved', async () => {
  const { search, settled } = await openHome();
  search().vm.$emit('open-location', '/charts');
  expect((await settled()).path).toBe('/charts');
});

it('shows a live feed the search resolved', async () => {
  const { search, settled } = await openHome();
  search().vm.$emit('show-live', vehicles);
  expect((await settled()).query).toMatchObject({
    layers: vehicles,
    open: 'sta-public-transport',
  });
});

it('keeps the map when the screen turns narrow', async () => {
  const { page } = await openHome(`?layers=${vehicles}`);
  const map = page.findComponent(mapViewStub).vm.$.uid;
  resize(true);
  await flushPromises();
  expect(page.findComponent(mapViewStub).vm.$.uid).toBe(map);
});

it('keeps a paused feed paused when the screen turns narrow', async () => {
  const { page } = await openHome(`?layers=${vehicles}`);
  await page.get('[data-test="home-live-pause"]').trigger('click');
  resize(true);
  await flushPromises();
  expect(page.get('[data-test="home-live-pause"]').text()).toBe('Resume');
});

it('moves the filters into a sheet when the screen turns narrow', async () => {
  const { page } = await openHome('?layers=parking-stations.inventory');
  expect(page.find('[data-test="home-filters-open"]').exists()).toBe(false);
  resize(true);
  await flushPromises();
  expect(page.find('[data-test="home-filters-open"]').exists()).toBe(true);
});

it('starts on a phone already narrow, without a desktop first paint', async () => {
  screen.matches = true;
  const { page } = await openHome('?layers=parking-stations.inventory');
  expect(page.find('[data-test="home-filters-open"]').exists()).toBe(true);
});

it("renders the targets of the What's new tour on the home", async () => {
  const { page } = await openHome();
  await whenTourStepsPresent(whatsNew, [
    'home-open',
    'home-map',
    'table-open',
    'home-to-table',
  ]);
  page.unmount();
});
