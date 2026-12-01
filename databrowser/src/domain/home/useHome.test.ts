// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  MapErrorEvent,
  MapLayerFeature,
} from 'opendatahub-vue-design/map';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { CatalogPage } from '../catalog/routeNames';
import mapDatasets from './__fixtures__/map-datasets.json';
import entries103 from './__fixtures__/entries-103.json';
import mapDistributions from './__fixtures__/map-distributions.json';
import type { Entry } from './search';
import { useHome, type Home } from './useHome';
import { selectionLayerId } from './selectionPin';

const get = vi.hoisted(() => vi.fn());

vi.mock('../catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../catalog/catalogApi')>()),
  catalogGet: get,
}));

enableAutoUnmount(afterEach);

beforeEach(() => {
  get.mockReset();
  get.mockResolvedValue(entries103);
});

const entries = entries103.items as Entry[];

const vehicles = 'sta-public-transport.gtfs-rt-vehicle-positions-json';

const siri = 'sta-public-transport.siri-vm';

async function mountHome(query: string, extra: unknown[] = []) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  });
  await router.push(`/${query}`);
  const queryClient = new QueryClient();
  queryClient.setQueryData(
    ['catalog', 'home', 'dataset-summaries'],
    mapDatasets.items
  );
  queryClient.setQueryData(
    ['catalog', 'home', 'distribution-summaries'],
    [...mapDistributions.items, ...extra]
  );
  let home: Home | undefined;
  mount(
    defineComponent({
      setup() {
        home = useHome();
        return () => null;
      },
    }),
    {
      global: {
        plugins: [router, createPinia(), [VueQueryPlugin, { queryClient }]],
      },
    }
  );
  const written = async () => {
    home!.url.flush();
    await flushPromises();
    return router.currentRoute.value.query;
  };
  return { home: home!, written, router };
}

it('reads the distributions on the map from the link', async () => {
  const { home } = await mountHome('?layers=parking-stations.inventory');
  expect([...home.enabled.value]).toEqual(['parking-stations.inventory']);
  expect(home.drawn.value.layers.map(({ id }) => id)).toEqual([
    'parking-stations.inventory',
  ]);
});

it('writes a distribution switched on into the link', async () => {
  const { home, written } = await mountHome('');
  home.showDistribution('parking-stations.inventory');
  expect((await written()).layers).toBe('parking-stations.inventory');
});

it('replaces the live feed on the map and names the one it replaced', async () => {
  const { home, written } = await mountHome(`?layers=${vehicles}`);
  home.showDistribution(siri);
  expect((await written()).layers).toBe(siri);
  expect(home.liveNotice.value).toEqual({ replaced: vehicles });
  home.dismissNotice();
  expect(home.liveNotice.value).toBeUndefined();
});

it('says one feed at a time when a dataset asks for two', async () => {
  const { home, written } = await mountHome('');
  home.setEnabled(new Set([vehicles, siri]));
  expect((await written()).layers).toBe(vehicles);
  expect(home.liveNotice.value).toEqual({ refused: true });
});

it('keeps the first of two feeds a link names and rewrites the link', async () => {
  const { home, written } = await mountHome(`?layers=${siri},${vehicles}`);
  expect((await written()).layers).toBe(siri);
  expect(home.liveNotice.value).toBeUndefined();
});

it('shows a distribution and opens its dataset in the rail', async () => {
  const { home, written } = await mountHome('?open=parking-stations');
  home.showDistribution(siri);
  await vi.waitFor(async () =>
    expect(await written()).toMatchObject({
      layers: siri,
      open: 'parking-stations,sta-public-transport',
    })
  );
});

it('opens a dataset in its category with its distributions listed', async () => {
  const { home, written } = await mountHome('?category=tourism');
  home.openDataset('parking-stations');
  await vi.waitFor(async () =>
    expect(await written()).toMatchObject({
      category: 'mobility',
      open: 'parking-stations',
    })
  );
});

it('asks the rail to show a dataset it opened', async () => {
  const { home } = await mountHome('');
  home.openDataset('parking-stations');
  expect(home.revealed.value).toEqual({
    datasetId: 'parking-stations',
    distributionId: undefined,
  });
});

it('asks the rail to show a distribution, with its dataset opened in its category', async () => {
  const { home, written } = await mountHome('?category=tourism');
  home.openDistribution('sta-public-transport.siri-et');
  expect(home.revealed.value).toEqual({
    datasetId: 'sta-public-transport',
    distributionId: 'sta-public-transport.siri-et',
  });
  await vi.waitFor(async () =>
    expect(await written()).toMatchObject({
      category: 'mobility',
      open: 'sta-public-transport',
    })
  );
});

it('opens the page of a distribution whose dataset the map draws nothing of', async () => {
  const lonely = {
    ...mapDistributions.items[0],
    id: 'lonely.static',
    datasetId: 'lonely',
    nature: 'static',
  };
  const { home, router } = await mountHome('', [lonely]);
  const push = vi.spyOn(router, 'push').mockResolvedValue(undefined);
  home.openDistribution('lonely.static');
  expect(home.revealed.value).toBeUndefined();
  expect(push).toHaveBeenCalledWith({
    name: CatalogPage.TABLE,
    params: { distributionId: 'lonely.static' },
    query: {},
  });
});

it('binds the search text to the link as typed', async () => {
  const { home, written } = await mountHome('?q=park%20');
  expect(home.query.value).toBe('park ');
  home.query.value = 'bus';
  expect((await written()).q).toBe('bus');
});

const parking = 'parking-stations.inventory';

const facilities = 'parking-stations.facilities-inventory';

const station103: MapLayerFeature = {
  layerId: parking,
  id: '103',
  title: 'P03 - Piazza Walther',
  properties: { id: '103', kind: 'ParkingStation' },
  geometry: { type: 'Point', coordinates: [11.355115, 46.497805] },
};

const notFound = (message: string): MapErrorEvent => ({
  code: 'selection-not-found',
  message,
});

it('selects a search entry with its layer off as a pin at its place', async () => {
  const { home, written } = await mountHome('');
  home.selection.selectEntry(entries[0]);
  expect(await written()).toMatchObject({
    sel: `${parking}:103`,
    map: '16/46.497805/11.355115',
  });
  expect(home.selection.current.value).toMatchObject({
    distributionId: parking,
    featureId: '103',
    title: 'P03 - Piazza Walther',
    kind: 'ParkingStation',
  });
  expect(home.selection.mapKey.value).toBe(`${selectionLayerId}:103`);
});

it('leaves the pin out of the legend', async () => {
  const { home } = await mountHome('');
  home.selection.selectEntry(entries[0]);
  expect(home.selection.pinLayer.value?.title).toBe('');
});

it('places the record of a link with its layer off from its distribution', async () => {
  const { home } = await mountHome(`?sel=${parking}:103`);
  await vi.waitFor(() =>
    expect(home.selection.mapKey.value).toBe(`${selectionLayerId}:103`)
  );
  expect(get).toHaveBeenCalledWith(
    '/entries',
    expect.objectContaining({ q: '103', distributionId: parking }),
    expect.anything()
  );
});

it('takes the exact record from entries that share its code', async () => {
  const shared = Array.from({ length: 7 }, (_, i) => ({
    ...entries[0],
    id: i === 6 ? '103' : `103${i}`,
    title: `Station ${i}`,
  }));
  get.mockResolvedValue({ ...entries103, items: shared });
  const { home } = await mountHome(`?sel=${parking}:103`);
  await vi.waitFor(() =>
    expect(home.selection.current.value?.title).toBe('Station 6')
  );
});

it('says when a link names a record the index cannot place', async () => {
  get.mockRejectedValue(new Error('entries unavailable'));
  const { home } = await mountHome(`?sel=${parking}:103`);
  await vi.waitFor(() => expect(home.selection.unavailable.value).toBe(true));
  expect(home.selection.mapKey.value).toBeUndefined();
  expect(home.url.state.value.sel).toEqual({ layer: parking, id: '103' });
});

it('keys the record of a link on its drawn layer by its record id', async () => {
  const { home } = await mountHome(`?layers=${parking}&sel=${parking}:103`);
  expect(home.selection.mapKey.value).toBe(`${parking}:103`);
  expect(home.selection.pinLayer.value).toBeUndefined();
  expect(get).not.toHaveBeenCalled();
});

it('keys the record of a merged layer by its distribution first', async () => {
  const { home } = await mountHome(
    `?layers=${parking},${facilities}&sel=${facilities}:103`
  );
  expect(home.drawn.value.layers.map(({ id }) => id)).toEqual([
    'parking-stations',
  ]);
  expect(home.selection.mapKey.value).toBe(`${facilities}:103`);
});

it('tries the merged layer of a record its tile gives no distribution', async () => {
  const { home } = await mountHome(
    `?layers=${parking},${facilities}&sel=${facilities}:103`
  );
  expect(home.selection.onMapError(notFound(`${facilities}:103`))).toBe(true);
  expect(home.selection.mapKey.value).toBe('parking-stations:103');
  expect(home.selection.missed.value).toBe(false);
});

it('misses a merged record once both its keys are not found', async () => {
  const { home } = await mountHome(
    `?layers=${parking},${facilities}&sel=${facilities}:103`
  );
  home.selection.onMapError(notFound(`${facilities}:103`));
  home.selection.onMapError(notFound('parking-stations:103'));
  expect(home.selection.missed.value).toBe(true);
});

it('keeps the link and shows the pin when the map cannot find the record', async () => {
  const { home } = await mountHome(`?layers=${parking}&sel=${parking}:103`);
  home.selection.onMapError(notFound(`${parking}:103`));
  expect(home.selection.missed.value).toBe(true);
  await vi.waitFor(() =>
    expect(home.selection.mapKey.value).toBe(`${selectionLayerId}:103`)
  );
  expect(home.url.state.value.sel).toEqual({ layer: parking, id: '103' });
});

it('says it cannot show a missed record the index cannot place', async () => {
  get.mockRejectedValue(new Error('entries unavailable'));
  const { home } = await mountHome(`?layers=${parking}&sel=${parking}:103`);
  home.selection.onMapError(notFound(`${parking}:103`));
  await vi.waitFor(() => expect(home.selection.unavailable.value).toBe(true));
  expect(home.selection.mapKey.value).toBeUndefined();
});

it('ignores a not-found error for another key', async () => {
  const { home } = await mountHome(`?layers=${parking}&sel=${parking}:103`);
  expect(home.selection.onMapError(notFound(`${parking}:999`))).toBe(false);
  expect(home.selection.missed.value).toBe(false);
});

it('looks afresh when the selection changes', async () => {
  const { home, written } = await mountHome(
    `?layers=${parking}&sel=${parking}:103`
  );
  home.selection.onMapError(notFound(`${parking}:103`));
  home.selection.pickFeature({ ...station103, id: '104' });
  await written();
  expect(home.selection.missed.value).toBe(false);
  expect(home.selection.mapKey.value).toBe(`${parking}:104`);
});

it('selects a record on its layer again after the layer was off', async () => {
  const { home, written } = await mountHome(`?layers=${parking}`);
  home.selection.pickFeature(station103);
  home.setEnabled(new Set());
  await written();
  expect(home.selection.mapKey.value).toBe(`${selectionLayerId}:103`);
  home.setEnabled(new Set([parking]));
  await written();
  expect(home.selection.mapKey.value).toBe(`${parking}:103`);
});

it('keeps the distribution of the link for a record several distributions hold', async () => {
  const { home, written } = await mountHome(
    `?layers=${parking},${facilities}&sel=${facilities}:103`
  );
  home.selection.pickFeature({ ...station103, layerId: '' });
  expect((await written()).sel).toBe(`${facilities}:103`);
  expect(home.selection.mapKey.value).toBe('103');
});

it('keeps a record picked on the map on its own layer, by its record id', async () => {
  const { home, written } = await mountHome(`?layers=${parking}`);
  home.selection.pickFeature(station103);
  expect((await written()).sel).toBe(`${parking}:103`);
  expect(home.selection.mapKey.value).toBe(`${parking}:103`);
  expect(home.selection.pinLayer.value).toBeUndefined();
});

it('turns a picked record into a pin when its layer goes off', async () => {
  const { home, written } = await mountHome(`?layers=${parking}`);
  home.selection.pickFeature(station103);
  home.setEnabled(new Set());
  expect(await written()).toMatchObject({ sel: `${parking}:103` });
  expect(home.selection.mapKey.value).toBe(`${selectionLayerId}:103`);
});

it('selects a live vehicle by its own id on its layer', async () => {
  const { home } = await mountHome(`?layers=${siri}&sel=${siri}:bus-7`);
  expect(home.selection.mapKey.value).toBe(`${siri}:bus-7`);
  expect(get).not.toHaveBeenCalled();
});

it('clears the selection from the link', async () => {
  const { home, written } = await mountHome(`?sel=${parking}:103`);
  home.selection.clear();
  expect((await written()).sel).toBeUndefined();
});

it('takes the first merged distribution for a record several hold and the link does not name', async () => {
  const { home, written } = await mountHome(`?layers=${parking},${facilities}`);
  home.selection.pickFeature({ ...station103, layerId: '' });
  expect((await written()).sel).toBe(`${facilities}:103`);
  expect(home.selection.mapKey.value).toBe('103');
});

it('never writes the merged layer as the distribution of a record', async () => {
  const { home, written } = await mountHome(`?layers=${parking},${facilities}`);
  home.selection.pickFeature({ ...station103, layerId: 'parking-stations' });
  expect((await written()).sel).toBe(`${facilities}:103`);
  expect(home.selection.mapKey.value).toBe('parking-stations:103');
});

it('looks again by distribution when a sibling switched off dissolves the merged layer', async () => {
  const { home, written } = await mountHome(
    `?layers=${parking},${facilities}&sel=${parking}:103`
  );
  home.selection.onMapError(notFound(`${parking}:103`));
  expect(home.selection.mapKey.value).toBe('parking-stations:103');
  home.setEnabled(new Set([parking]));
  await written();
  expect(home.drawn.value.layers.map(({ id }) => id)).toEqual([parking]);
  expect(home.selection.mapKey.value).toBe(`${parking}:103`);
});

it('hands the map back the key it announced, until the record it picked arrives', async () => {
  const { home } = await mountHome(`?layers=${parking}`);
  home.selection.announce(`${parking}:103`);
  expect(home.selection.mapKey.value).toBe(`${parking}:103`);
  home.selection.pickFeature(station103);
  expect(home.selection.mapKey.value).toBe(`${parking}:103`);
  expect(home.selection.current.value?.featureId).toBe('103');
});

it('forgets an announced key the map cannot find, and leaves the link alone', async () => {
  const { home } = await mountHome(`?layers=${parking}`);
  home.selection.announce(`${parking}:999`);
  expect(home.selection.onMapError(notFound(`${parking}:999`))).toBe(false);
  expect(home.selection.mapKey.value).toBeUndefined();
});

it('forgets an announced key when the selection is cleared', async () => {
  const { home } = await mountHome(`?layers=${parking}`);
  home.selection.announce(`${parking}:103`);
  home.selection.clear();
  expect(home.selection.mapKey.value).toBeUndefined();
});
