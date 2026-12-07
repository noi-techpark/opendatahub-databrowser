// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { defineComponent, h, type Plugin, type PropType } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import { CatalogPage } from '../../catalog/routeNames';
import { ChartsPageName } from '../../timeseries/chartsRoute';
import { HomePageName } from '../homeRoute';
import mapCollections from './map-collections.json';
import mapCatalogDatasets from './map-datasets.json';

// The home's mounted tests run without WebGL: the map and the filter panel
// are stand-ins that show their slots and take their props

interface StubLayer {
  id: string;
  source?: {
    features?: { id: string; properties?: Record<string, unknown> }[];
  };
}

// A drawn feature's properties come with it; its title names the selection
const recordOf = (layers: unknown[], selected: string) => {
  const found = (layers as StubLayer[])
    .flatMap((layer) =>
      (layer.source?.features ?? []).map((f) => ({
        key: `${layer.id}:${f.id}`,
        f,
      }))
    )
    .find(({ key }) => key === selected);
  return {
    title: `title of ${selected}`,
    properties: found?.f.properties ?? {},
  };
};

export const mapViewStub = defineComponent({
  name: 'MapView',
  props: {
    layers: { type: Array as PropType<unknown[]>, default: () => [] },
    selected: { type: String, default: undefined },
    labels: { type: Object, default: () => ({}) },
    featureStyle: { type: Function, default: undefined },
    center: { type: Array as PropType<number[]>, default: undefined },
    zoom: { type: Number, default: undefined },
    bounds: { type: Array as PropType<number[]>, default: undefined },
  },
  emits: ['update:selected', 'select', 'state', 'ready', 'error'],
  setup(props, { slots, emit, expose }) {
    expose({ flyTo: () => undefined });
    return () =>
      h('div', { 'data-test': 'map' }, [
        slots.toolbar?.(),
        props.selected
          ? slots.detail?.({
              close: () => emit('update:selected', undefined),
              record: recordOf(props.layers, props.selected),
            })
          : null,
        props.layers.length ? null : slots.empty?.(),
      ]);
  },
});

export const layerFiltersStub = defineComponent({
  name: 'MapLayerFilters',
  props: {
    modelValue: { type: Object, default: () => ({}) },
    layers: { type: Array, default: () => [] },
    open: Boolean,
    labels: { type: Object, default: () => ({}) },
    names: { type: Object, default: () => ({}) },
  },
  emits: ['update:modelValue', 'apply'],
  setup: () => () =>
    h('div', { 'data-test': 'layer-filters' }, [
      h('button', { type: 'button', 'data-test': 'layer-filters-button' }),
    ]),
});

export const i18n = () =>
  createI18n({ legacy: false, locale: 'en', messages: { en } });

const blank = { render: () => null };

export async function homeRouter(query = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: HomePageName, component: blank },
      { path: '/charts', name: ChartsPageName, component: blank },
      {
        path: '/catalog/datasets',
        name: CatalogPage.PICK,
        component: blank,
      },
      {
        path: '/catalog/datasets/:catalogDatasetId',
        name: CatalogPage.TABLE,
        component: blank,
      },
      {
        path: '/catalog/datasets/:catalogDatasetId/records/:recordId',
        name: CatalogPage.RECORD,
        component: blank,
      },
    ],
  });
  await router.push(`/${query}`);
  return router;
}

/** The plugins of the home, with the catalog summaries already read. */
export function homePlugins(
  router: ReturnType<typeof createRouter>
): (Plugin | [Plugin, ...unknown[]])[] {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient.setQueryData(
    ['catalog', 'home', 'collection-summaries'],
    mapCollections.items
  );
  queryClient.setQueryData(
    ['catalog', 'home', 'catalog-dataset-summaries'],
    mapCatalogDatasets.items
  );
  return [router, createPinia(), i18n(), [VueQueryPlugin, { queryClient }]];
}
