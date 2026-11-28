// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter, type Router } from 'vue-router';
import en from '@/locales/en.json';
import legacy from '../../catalog/__fixtures__/legacyUrls.catalog.json';
import { CatalogPage } from '../../catalog/routeNames';
import { ChartsPageName } from '../../timeseries/chartsRoute';
import { decodeChartsState } from '../../timeseries/chartsUrlState';
import entries from '../__fixtures__/entries-103.json';
import map from '../__fixtures__/map-distributions.json';
import datasets from '../__fixtures__/selection-datasets.json';
import { entrySelection, type HomeSelection } from '../selection';
import type { Entry } from '../search';
import SelectionCard from './SelectionCard.vue';

const api = vi.hoisted(() => ({
  summaries: vi.fn(),
  fetchDataset: vi.fn(),
  stationChartSeries: vi.fn(),
}));

vi.mock('../../catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../catalog/catalogApi')>()),
  fetchAllDistributionSummaries: api.summaries,
  fetchDataset: api.fetchDataset,
}));

vi.mock('../../viewers/timeseries/rowActions', () => ({
  stationChartSeries: api.stationChartSeries,
}));

const byId: Record<string, unknown> = datasets;

const station = entrySelection(entries.items[0] as Entry);

const otherStation = entrySelection(entries.items[1] as Entry);

const vehicle: HomeSelection = {
  distributionId: 'sta-public-transport.siri-vm',
  featureId: 'ch:1:sjyid:100001:3-001',
  title: 'R 103',
};

const accommodation: HomeSelection = {
  distributionId: 'accommodation.accommodations',
  featureId: 'ABC123',
  title: 'Hotel Laurin',
  kind: 'accommodation',
};

const occupied = {
  key: 'ParkingStation~103~occupied~300',
  kind: 'number',
  unit: '',
};

let router: Router;

let wrapper: ReturnType<typeof mount>;

beforeEach(async () => {
  api.summaries.mockReset();
  api.summaries.mockResolvedValue([...legacy.items, ...map.items]);
  api.fetchDataset.mockReset();
  api.fetchDataset.mockImplementation(async (id: string) => byId[id]);
  api.stationChartSeries.mockReset();
  api.stationChartSeries.mockResolvedValue([occupied]);
  const page = { template: '<div />' };
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/charts', name: ChartsPageName, component: page },
      {
        path: '/catalog/distributions/:distributionId',
        name: CatalogPage.TABLE,
        component: page,
      },
      {
        path: '/catalog/distributions/:distributionId/records/:recordId',
        name: CatalogPage.RECORD,
        component: page,
      },
    ],
  });
  await router.push('/');
});

afterEach(() => wrapper.unmount());

const render = async (selection: HomeSelection, destination?: string) => {
  wrapper = mount(SelectionCard, {
    attachTo: document.body,
    props: { selection, destination },
    global: {
      plugins: [
        router,
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
        [
          VueQueryPlugin,
          {
            queryClient: new QueryClient({
              defaultOptions: { queries: { retry: false } },
            }),
          },
        ],
      ],
    },
  });
  await flushPromises();
};

const find = (test: string) => wrapper.find(`[data-test="${test}"]`);

const href = (test: string) =>
  wrapper.get(`[data-test="${test}"]`).attributes('href');

const showInCharts = async () => {
  await wrapper.get('[data-test="selection-show-in-charts"]').trigger('click');
  await flushPromises();
};

it('shows the title and kind of a station', async () => {
  await render(station);
  expect(find('selection-title').text()).toBe('P03 - Piazza Walther');
  expect(find('selection-kind').text()).toBe('ParkingStation');
});

it('names the distribution and dataset of a station', async () => {
  await render(station);
  expect(find('selection-distribution').text()).toBe(
    'Parking stations, inventory'
  );
  expect(find('selection-dataset').text()).toBe('Parking stations');
});

it('opens the record page of a station', async () => {
  await render(station);
  expect(href('selection-openEntry')).toBe(
    '/catalog/distributions/parking-stations.inventory/records/103'
  );
});

it('shows a station in the charts with its series', async () => {
  await render(station);
  await showInCharts();
  expect(api.stationChartSeries).toHaveBeenCalledWith({
    stype: 'ParkingStation',
    scode: '103',
    datasetId: 'parking-stations',
  });
  expect(router.currentRoute.value.name).toBe(ChartsPageName);
  expect(
    decodeChartsState(router.currentRoute.value.query).panels[0].keys
  ).toEqual([occupied.key]);
});

it('says when the series of a station cannot be read', async () => {
  api.stationChartSeries.mockRejectedValue(new Error('timeout'));
  await render(station);
  await showInCharts();
  expect(find('selection-charts-failed').exists()).toBe(true);
  expect(router.currentRoute.value.fullPath).toBe('/');
});

it('says when a station has no series to chart', async () => {
  api.stationChartSeries.mockResolvedValue([]);
  await render(station);
  await showInCharts();
  expect(find('selection-charts-empty').exists()).toBe(true);
  expect(router.currentRoute.value.fullPath).toBe('/');
});

it('offers the charts again when the navigation is refused', async () => {
  router.beforeEach((to) => to.name !== ChartsPageName);
  await render(station);
  await showInCharts();
  const button = wrapper.get('[data-test="selection-show-in-charts"]');
  expect(button.attributes('disabled')).toBeUndefined();
  expect(find('selection-charts-failed').exists()).toBe(false);
});

it('ignores the series of a station that is no longer selected', async () => {
  let answer!: (series: unknown[]) => void;
  api.stationChartSeries.mockReturnValue(
    new Promise((resolve) => (answer = resolve))
  );
  await render(station);
  await showInCharts();
  await wrapper.setProps({ selection: otherStation });
  answer([occupied]);
  await flushPromises();
  expect(router.currentRoute.value.fullPath).toBe('/');
});

it('forgets the charts state of the previous selection', async () => {
  api.stationChartSeries.mockRejectedValue(new Error('timeout'));
  await render(station);
  await showInCharts();
  await wrapper.setProps({ selection: otherStation });
  expect(find('selection-charts-failed').exists()).toBe(false);
});

it('opens the record page of a content record', async () => {
  await render(accommodation);
  expect(href('selection-openEntry')).toBe(
    '/catalog/distributions/accommodation.accommodations/records/ABC123'
  );
});

it('offers no charts for a content record', async () => {
  await render(accommodation);
  expect(find('selection-show-in-charts').exists()).toBe(false);
});

it('opens the feed page of a live vehicle', async () => {
  await render(vehicle);
  expect(href('selection-openFeed')).toBe(
    '/catalog/distributions/sta-public-transport.siri-vm'
  );
});

it('shows where a vehicle is headed, and no destination without one', async () => {
  await render(vehicle, 'Fortezza');
  expect(find('selection-destination').text()).toBe('Fortezza');
  wrapper.unmount();
  await render(station);
  expect(find('selection-destination').exists()).toBe(false);
});

it('offers no record page and no charts for a live vehicle', async () => {
  await render(vehicle);
  expect(find('selection-openEntry').exists()).toBe(false);
  expect(find('selection-show-in-charts').exists()).toBe(false);
});

it('opens a feature of a transit archive as its entry', async () => {
  await render({
    distributionId: 'sta-public-transport.gtfs-static',
    featureId: 'it:22021:5853:0:3001',
    title: 'Bolzano, Piazza Walther',
    kind: 'stop',
  });
  expect(href('selection-openEntry')).toBe(
    '/catalog/distributions/sta-public-transport.gtfs-static/records/it:22021:5853:0:3001'
  );
});

it('opens the distribution of a record no viewer shows', async () => {
  api.summaries.mockResolvedValue([
    ...legacy.items,
    ...map.items.map((d) =>
      d.id === 'sta-public-transport.gtfs-static'
        ? { ...d, nature: 'archive' }
        : d
    ),
  ]);
  await render({
    distributionId: 'sta-public-transport.gtfs-static',
    featureId: 'it:22021:5853:0:3001',
    title: 'Bolzano, Piazza Walther',
    kind: 'stop',
  });
  expect(href('selection-openDistribution')).toBe(
    '/catalog/distributions/sta-public-transport.gtfs-static'
  );
});

it('still opens the distribution when the catalog cannot be read', async () => {
  api.summaries.mockRejectedValue(new Error('offline'));
  await render(station);
  // The summaries retry once
  await vi.waitFor(() => expect(find('selection-failed').exists()).toBe(true), {
    timeout: 3000,
  });
  expect(href('selection-openDistribution')).toBe(
    '/catalog/distributions/parking-stations.inventory'
  );
});

it('keeps its actions when the dataset cannot be read', async () => {
  api.fetchDataset.mockRejectedValue(new Error('offline'));
  await render(station);
  await vi.waitFor(() => expect(api.fetchDataset).toHaveBeenCalledTimes(2), {
    timeout: 3000,
  });
  await flushPromises();
  expect(find('selection-dataset').text()).toBe('parking-stations');
  expect(find('selection-openEntry').exists()).toBe(true);
  expect(find('selection-show-in-charts').exists()).toBe(true);
});
