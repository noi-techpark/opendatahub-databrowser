// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  MapFeatureStyle,
  MapLayerFeature,
  MapLayerSpec,
} from 'opendatahub-vue-design/map';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import type { Router } from 'vue-router';
import gtfs from '../../live/__fixtures__/gtfs.json';
import siriAnswer from '../../live/__fixtures__/siri.xml?raw';
import entries103 from '../__fixtures__/entries-103.json';
import {
  homePlugins,
  homeRouter,
  layerFiltersStub,
  mapViewStub,
} from '../__fixtures__/homeHarness';
import { useHome, type Home } from '../useHome';
import HomeMap from './HomeMap.vue';

vi.mock('@/designSystem/map', async () => ({
  MapView: (await import('../__fixtures__/homeHarness')).mapViewStub,
}));

vi.mock('opendatahub-vue-design/map', async (importOriginal) => ({
  ...(await importOriginal<typeof import('opendatahub-vue-design/map')>()),
  MapLayerFilters: (await import('../__fixtures__/homeHarness'))
    .layerFiltersStub,
}));

const cardStub = defineComponent({
  name: 'SelectionCard',
  props: {
    selection: { type: Object, required: true },
    destination: { type: String, default: undefined },
  },
  setup: (props) => () =>
    h('section', { 'data-test': 'card' }, String(props.selection.title)),
});

type Style = (feature: MapLayerFeature) => MapFeatureStyle | undefined;

const vehicles = 'sta-public-transport.gtfs-rt-vehicle-positions-json';

const siri = 'sta-public-transport.siri-vm';

const parking = 'parking-stations.inventory';

const station103 = {
  layerId: parking,
  id: '103',
  title: 'P03 - Piazza Walther',
  properties: { id: '103', kind: 'ParkingStation' },
  geometry: { type: 'Point', coordinates: [11.355115, 46.497805] },
};

const get = vi.hoisted(() => vi.fn());

vi.mock('../../catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../catalog/catalogApi')>()),
  catalogGet: get,
}));

const fetcher = vi.fn();

enableAutoUnmount(afterEach);

beforeEach(() => {
  get.mockReset();
  get.mockResolvedValue(entries103);
  fetcher.mockReset();
  fetcher.mockImplementation(() =>
    Promise.resolve(new Response(JSON.stringify(gtfs)))
  );
  vi.stubGlobal('fetch', fetcher);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function mountMap(query: string, phone = false, settle = true) {
  const router: Router = await homeRouter(query);
  let home: Home | undefined;
  const wrapper = mount(
    defineComponent({
      setup() {
        home = useHome();
        return () => h(HomeMap, { home: home!, phone });
      },
    }),
    {
      global: {
        plugins: homePlugins(router),
        stubs: { SelectionCard: cardStub },
      },
    }
  );
  if (settle) await flushPromises();
  const map = () => wrapper.findComponent(mapViewStub);
  const layers = () => map().props('layers') as MapLayerSpec[];
  const written = async () => {
    home!.url.flush();
    await flushPromises();
    return router.currentRoute.value.query;
  };
  return { wrapper, home: home!, map, layers, written };
}

it('writes the filters chosen in the panel into the link', async () => {
  const { wrapper, written } = await mountMap(`?layers=${parking}`);
  wrapper
    .findComponent(layerFiltersStub)
    .vm.$emit('update:modelValue', { active: ['true'] });
  expect((await written()).filter).toBe('active:true');
});

it('draws each tiles layer with the filter it takes', async () => {
  const { wrapper, layers } = await mountMap(
    `?layers=${parking}&filter=active:true`
  );
  wrapper
    .findComponent(layerFiltersStub)
    .vm.$emit('apply', { [parking]: { active: ['true'] } }, []);
  await nextTick();
  expect(layers()[0].source).toMatchObject({ filter: { active: ['true'] } });
});

it('holds a layer back while its filters are pending', async () => {
  const { wrapper, layers } = await mountMap(
    `?layers=${parking},sta-public-transport.netex&filter=active:true`
  );
  wrapper
    .findComponent(layerFiltersStub)
    .vm.$emit('apply', { 'sta-public-transport.netex': {} }, [parking]);
  await nextTick();
  expect(layers().map(({ id }) => id)).toEqual(['sta-public-transport.netex']);
});

it('says which feed a new one replaced', async () => {
  const { wrapper, home } = await mountMap(`?layers=${vehicles}`);
  home.showDistribution(siri);
  await flushPromises();
  expect(wrapper.find('[data-test="home-live-notice"]').text()).toContain(
    'replaced STA vehicle positions (GTFS-RT JSON)'
  );
});

it('draws the live layer with callouts and keeps them through updates', async () => {
  const { layers } = await mountMap(`?layers=${vehicles}`);
  await vi.waitFor(() =>
    expect(layers().find(({ id }) => id === vehicles)?.source).toMatchObject({
      type: 'live',
      marker: 'callout',
      features: [{}, {}, {}],
    })
  );
});

it('dims a vehicle that crosses five minutes with no new read, and redraws only its pins', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime((gtfs.header.timestamp + 60) * 1000);
  try {
    const { map, layers } = await mountMap(`?layers=${vehicles}`);
    await vi.waitFor(() =>
      expect(layers().find(({ id }) => id === vehicles)?.source).toMatchObject({
        features: [{}, {}, {}],
      })
    );
    const [layersBefore, styleBefore] = [
      layers(),
      map().props('featureStyle') as Style,
    ];
    const stateOf = (id: string) =>
      (map().props('featureStyle') as Style)({
        layerId: vehicles,
        id,
        title: id,
        properties: {},
        geometry: { type: 'Point', coordinates: [11, 46] },
      })?.state;
    expect(stateOf('499')).toBeUndefined();
    vi.setSystemTime(Date.now() + 30_000);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(map().props('featureStyle')).toBe(styleBefore);
    vi.setSystemTime(Date.now() + 90_000);
    await vi.waitFor(() => expect(stateOf('499')).toBe('stale'));
    expect(stateOf('709')).toBeUndefined();
    expect(map().props('featureStyle')).not.toBe(styleBefore);
    expect(layers()).toBe(layersBefore);
  } finally {
    vi.useRealTimers();
  }
});

it('shows where a selected vehicle is headed', async () => {
  fetcher.mockImplementation(() => Promise.resolve(new Response(siriAnswer)));
  const { wrapper } = await mountMap(`?layers=${siri}&sel=${siri}:7040`);
  await vi.waitFor(() =>
    expect(
      wrapper.findComponent({ name: 'SelectionCard' }).props('destination')
    ).toBe('Laces')
  );
});

it('reads a large feed whole and says its size where it is large', async () => {
  const big = JSON.stringify(gtfs) + ' '.repeat(1_200_000);
  fetcher.mockImplementation(() => Promise.resolve(new Response(big)));
  const phone = await mountMap(`?layers=${vehicles}`, true);
  await vi.waitFor(() =>
    expect(phone.wrapper.text()).toContain('This feed is 1.2 MB per refresh.')
  );
  expect(phone.wrapper.text()).toMatch(/\d+ vehicles/);
  phone.wrapper.unmount();
  const desktop = await mountMap(`?layers=${vehicles}`);
  await vi.waitFor(() =>
    expect(desktop.wrapper.text()).toMatch(/\d+ vehicles/)
  );
  expect(desktop.wrapper.text()).not.toContain('per refresh');
});

it('keeps the refresh chosen for a large feed in the address', async () => {
  const big = JSON.stringify(gtfs) + ' '.repeat(1_200_000);
  fetcher.mockImplementation(() => Promise.resolve(new Response(big)));
  const { wrapper, written } = await mountMap(`?layers=${vehicles}`, true);
  await vi.waitFor(() =>
    expect(wrapper.find('[data-test="live-large-manual"]').exists()).toBe(true)
  );
  await wrapper.get('[data-test="live-large-manual"]').trigger('click');
  expect((await written()).refresh).toBe('manual');
});

it('selects a record picked on the map by its record id', async () => {
  const { map, written } = await mountMap(`?layers=${parking}`);
  map().vm.$emit('select', { feature: station103 });
  expect((await written()).sel).toBe(`${parking}:103`);
  await nextTick();
  expect(map().props('selected')).toBe(`${parking}:103`);
});

it('shows the card of the selection in the map panel', async () => {
  const { wrapper } = await mountMap(`?layers=${siri}&sel=${siri}:bus-7`);
  expect(wrapper.find('[data-test="card"]').text()).toBe(
    `title of ${siri}:bus-7`
  );
});

it('clears the selection when the map closes its panel', async () => {
  const { map, written } = await mountMap(`?layers=${siri}&sel=${siri}:bus-7`);
  map().vm.$emit('update:selected', undefined);
  expect((await written()).sel).toBeUndefined();
});

it('hands the map the record of a link on its drawn layer', async () => {
  const { map } = await mountMap(`?layers=${parking}&sel=${parking}:103`);
  expect(map().props('selected')).toBe(`${parking}:103`);
  expect(get).not.toHaveBeenCalled();
});

it('keeps the link and shows the pin when the map cannot find the record', async () => {
  const { map, layers, written } = await mountMap(
    `?layers=${parking}&sel=${parking}:103`
  );
  map().vm.$emit('error', {
    code: 'selection-not-found',
    message: `${parking}:103`,
  });
  map().vm.$emit('update:selected', undefined);
  await vi.waitFor(() => expect(map().props('selected')).toBe('selection:103'));
  expect(layers().map(({ id }) => id)).toContain('selection');
  expect((await written()).sel).toBe(`${parking}:103`);
});

it('says so when the map and the index both cannot place the record', async () => {
  get.mockRejectedValue(new Error('entries unavailable'));
  const { wrapper, map, written } = await mountMap(
    `?layers=${parking}&sel=${parking}:103`
  );
  map().vm.$emit('error', {
    code: 'selection-not-found',
    message: `${parking}:103`,
  });
  map().vm.$emit('update:selected', undefined);
  await vi.waitFor(() =>
    expect(
      wrapper.find('[data-test="home-selection-unavailable"]').exists()
    ).toBe(true)
  );
  expect((await written()).sel).toBe(`${parking}:103`);
});

it('shows the pin of a link whose layer is off', async () => {
  const { map, layers } = await mountMap(`?sel=${parking}:103`);
  await vi.waitFor(() => expect(map().props('selected')).toBe('selection:103'));
  expect(layers().map(({ id }) => id)).toEqual(['selection']);
});

it('keeps a picked record as a pin when its layer goes off', async () => {
  const { home, map, layers, written } = await mountMap(`?layers=${parking}`);
  map().vm.$emit('select', { feature: station103 });
  await written();
  home.setEnabled(new Set());
  await nextTick();
  expect(map().props('selected')).toBe('selection:103');
  expect(layers().map(({ id }) => id)).toEqual(['selection']);
  expect((await written()).sel).toBe(`${parking}:103`);
});

it('offers the record page of a link it cannot place', async () => {
  get.mockRejectedValue(new Error('entries unavailable'));
  const { wrapper } = await mountMap(`?sel=${parking}:103`);
  await vi.waitFor(() =>
    expect(
      wrapper.find('[data-test="home-selection-unavailable"]').exists()
    ).toBe(true)
  );
  const notice = wrapper.get('[data-test="home-selection-unavailable"]');
  expect(notice.text()).toContain(
    'The selected entry cannot be shown on the map.'
  );
  expect(notice.get('a').attributes('href')).toBe(
    `/catalog/distributions/${parking}/records/103`
  );
});

it('passes its own strings to the map', async () => {
  const { map } = await mountMap('');
  expect(map().props('labels')).toMatchObject({
    cluster: '{count} places',
    close: 'Close details',
  });
});

const missRecord = (map: () => VueWrapper, key: string) => {
  map().vm.$emit('error', { code: 'selection-not-found', message: key });
  map().vm.$emit('update:selected', undefined);
};

it('clears the link on a deselect right after a clearing it ignored', async () => {
  const { map, written } = await mountMap(
    `?layers=${parking}&sel=${parking}:103`
  );
  missRecord(map, `${parking}:103`);
  expect((await written()).sel).toBe(`${parking}:103`);
  map().vm.$emit('update:selected', undefined);
  expect((await written()).sel).toBeUndefined();
});

it('clears the link after a not-found for another key', async () => {
  const { map, written } = await mountMap(
    `?layers=${parking}&sel=${parking}:103`
  );
  missRecord(map, `${parking}:999`);
  expect((await written()).sel).toBeUndefined();
});

it('tries the merged layer, then misses, keeping the link', async () => {
  const { map, written } = await mountMap(
    `?layers=${parking},parking-stations.facilities-inventory&sel=${parking}:103`
  );
  expect(map().props('selected')).toBe(`${parking}:103`);
  missRecord(map, `${parking}:103`);
  await nextTick();
  expect(map().props('selected')).toBe('parking-stations:103');
  missRecord(map, 'parking-stations:103');
  await vi.waitFor(() => expect(map().props('selected')).toBe('selection:103'));
  expect((await written()).sel).toBe(`${parking}:103`);
});

it('looks for a missed record again when its layer comes back', async () => {
  const { home, map, written } = await mountMap(
    `?layers=${parking}&sel=${parking}:103`
  );
  missRecord(map, `${parking}:103`);
  await vi.waitFor(() => expect(map().props('selected')).toBe('selection:103'));
  home.setEnabled(new Set());
  await written();
  home.setEnabled(new Set([parking]));
  await written();
  expect(map().props('selected')).toBe(`${parking}:103`);
});

it('mounts the notice region empty and then says the record is missing', async () => {
  const { wrapper } = await mountMap(
    `?sel=${parking}:${'x'.repeat(101)}`,
    false,
    false
  );
  const region = () => wrapper.get('[role="status"]');
  expect(region().text()).toBe('');
  await flushPromises();
  expect(region().text()).toContain(
    'The selected entry cannot be shown on the map.'
  );
});

it('clears the link from the notice', async () => {
  const { wrapper, written } = await mountMap(
    `?sel=${parking}:${'x'.repeat(101)}`
  );
  await wrapper.get('[data-test="home-selection-clear"]').trigger('click');
  expect((await written()).sel).toBeUndefined();
});

const place104 = {
  ...station103,
  id: '104',
  title: 'P04 - Bozen Süd',
  properties: { id: '104' },
};

// The map's `selected` is controlled by the page: a pin, or a place chosen
// from the list of a cluster, is named in `update:selected`, and its record
// follows in `select` only once the page has handed the key back
it.each([
  ['a single pin', station103],
  ['a place chosen from a cluster', place104],
])('opens the card of %s', async (_, feature) => {
  const { wrapper, map, written } = await mountMap(`?layers=${parking}`);
  const key = `${parking}:${feature.id}`;
  map().vm.$emit('update:selected', key);
  await nextTick();
  expect(map().props('selected')).toBe(key);
  map().vm.$emit('select', { feature });
  expect((await written()).sel).toBe(key);
  await nextTick();
  expect(wrapper.find('[data-test="card"]').text()).toBe(`title of ${key}`);
});

it('returns to the list of the cluster when the card is left', async () => {
  const { wrapper, map, written } = await mountMap(`?layers=${parking}`);
  map().vm.$emit('update:selected', `${parking}:104`);
  map().vm.$emit('select', { feature: place104 });
  await written();
  map().vm.$emit('update:selected', undefined);
  expect((await written()).sel).toBeUndefined();
  await nextTick();
  expect(map().props('selected')).toBeUndefined();
  expect(wrapper.find('[data-test="card"]').exists()).toBe(false);
});
