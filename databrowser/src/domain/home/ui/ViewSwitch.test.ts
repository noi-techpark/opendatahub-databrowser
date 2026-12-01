// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { beforeEach, expect, it } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter, type Router } from 'vue-router';
import en from '@/locales/en.json';
import { CatalogPage } from '../../catalog/routeNames';
import { ChartsPageName } from '../../timeseries/chartsRoute';
import ViewSwitch from './ViewSwitch.vue';

let pinia: Pinia;

let router: Router;

beforeEach(() => {
  pinia = createPinia();
  setActivePinia(pinia);
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'Home', component: { template: '<div />' } },
      {
        path: '/charts',
        name: ChartsPageName,
        component: { template: '<div />' },
      },
      {
        path: '/catalog/distributions',
        name: CatalogPage.PICK,
        component: { template: '<div />' },
      },
    ],
  });
});

const mountAt = async (path: string, current: 'map' | 'charts') => {
  await router.push(path);
  return mount(ViewSwitch, {
    props: { current },
    global: {
      plugins: [
        router,
        pinia,
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
    },
  });
};

const press = async (
  wrapper: Awaited<ReturnType<typeof mountAt>>,
  view: string
) => {
  await wrapper.get(`[data-test="view-switch-${view}"]`).trigger('click');
  await flushPromises();
};

it('is a labelled navigation', async () => {
  const wrapper = await mountAt('/', 'map');
  expect(wrapper.get('nav').attributes('aria-label')).toBe('View');
});

it('marks the current view as the current page', async () => {
  const wrapper = await mountAt('/', 'map');
  expect(
    wrapper.get('[data-test="view-switch-map"]').attributes('aria-current')
  ).toBe('page');
  expect(
    wrapper.get('[data-test="view-switch-charts"]').attributes('aria-current')
  ).toBeUndefined();
});

it('links to the remembered address, so it opens in a new tab too', async () => {
  const charts = await mountAt('/charts?t=3d', 'charts');
  charts.unmount();
  const map = await mountAt('/', 'map');
  expect(map.get('[data-test="view-switch-charts"]').attributes('href')).toBe(
    '/charts?t=3d'
  );
});

it('opens the empty charts before the charts were visited', async () => {
  const wrapper = await mountAt('/', 'map');
  await press(wrapper, 'charts');
  expect(router.currentRoute.value.fullPath).toBe('/charts');
});

it('returns to the charts as they were left', async () => {
  const charts = await mountAt('/charts?p=a~x&t=3d', 'charts');
  charts.unmount();
  const map = await mountAt('/?q=103', 'map');
  await press(map, 'charts');
  expect(router.currentRoute.value.fullPath).toBe('/charts?p=a~x&t=3d');
});

it('returns to the map as it was left', async () => {
  const map = await mountAt('/?q=103', 'map');
  await router.push('/?q=103&sel=x');
  map.unmount();
  const charts = await mountAt('/charts', 'charts');
  await press(charts, 'map');
  expect(router.currentRoute.value.fullPath).toBe('/?q=103&sel=x');
});

it('does not take the address of the page it leaves for', async () => {
  const charts = await mountAt('/charts?t=3d', 'charts');
  await press(charts, 'map');
  charts.unmount();
  const map = await mountAt('/', 'map');
  await press(map, 'charts');
  expect(router.currentRoute.value.fullPath).toBe('/charts?t=3d');
});

it('stays on the current view when it is pressed again', async () => {
  const wrapper = await mountAt('/?q=103', 'map');
  await press(wrapper, 'map');
  expect(router.currentRoute.value.fullPath).toBe('/?q=103');
});

it('offers the table beside the map and the charts, opening it with no distribution chosen', async () => {
  const wrapper = await mountAt('/', 'map');
  expect(wrapper.findAll('nav a').map((a) => a.text())).toEqual([
    'Map',
    'Charts',
    'Table',
  ]);
  await press(wrapper, 'table');
  expect(router.currentRoute.value.fullPath).toBe('/catalog/distributions');
});
