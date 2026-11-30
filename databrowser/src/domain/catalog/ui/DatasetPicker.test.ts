// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import { ViewRegistry } from '../../datasets/config/registry/types';
import { DatasetConfig } from '../../datasets/config/types';
import { buildDatasetOptions } from '../datasetOptions';
import { DatasetSummary, DistributionSummary } from '../types';
import DatasetPicker from './DatasetPicker.vue';

const config = {} as DatasetConfig;
const registry: ViewRegistry = {
  distributions: {},
  keys: {
    'opendatahub-content/v1/Accommodation': config,
    'opendatahub-content/v1/AccommodationRoom': config,
  },
  wildcards: {},
};

const distribution = (
  id: string,
  datasetId: string,
  standard: DistributionSummary['standard']
): DistributionSummary => ({
  id,
  datasetId,
  title: { en: id },
  standard,
  mediaType: 'application/zip',
  nature: 'static',
  lifecycle: 'supported',
  closed: false,
  accessURL: `https://example.org/${id}`,
  health: 'reachable',
});

const content = (entity: string) => ({
  name: 'opendatahub-content',
  version: 'v1',
  entity,
});

const dataset = (id: string, title: string): DatasetSummary => ({
  id,
  detail: { en: { title } },
  hasLanguage: ['en'],
  tags: [],
  standards: [],
  categories: [],
});

// Alphabetically the content datasets come first, and "Zebra" is the only
// catalog dataset
const options = buildDatasetOptions(
  [
    dataset('accommodation', 'Accommodation'),
    dataset('museums', 'Museums'),
    dataset('zebra', 'Zebra transit'),
  ],
  [
    distribution(
      'accommodation.rooms',
      'accommodation',
      content('AccommodationRoom')
    ),
    distribution(
      'accommodation.all',
      'accommodation',
      content('Accommodation')
    ),
    distribution('museums.pois', 'museums', content('Accommodation')),
    distribution('zebra.gtfs', 'zebra', { name: 'gtfs' }),
    distribution('zebra.netex', 'zebra', { name: 'netex' }),
  ],
  [],
  'en',
  'databrowser',
  registry
);

vi.mock('../useDatasetOptions', () => ({
  useDatasetOptions: () => ({
    options: ref(options),
    isLoading: ref(false),
    error: ref(undefined),
  }),
}));

// A layout for happy-dom, which has none: the list shows 100 px of its
// content, in which the current distribution sits at 500 px
const layout: Record<string, { top: number; height: number }> = {
  'dataset-picker-list': { top: 0, height: 100 },
  'distribution-option-accommodation.rooms': { top: 500, height: 40 },
};

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const box = layout[this.getAttribute('data-test') ?? ''];
      const { top = 0, height = 0 } = box ?? {};
      return { top, height, bottom: top + height } as DOMRect;
    }
  );
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const mountPicker = (props: Record<string, string> = {}) =>
  mount(DatasetPicker, {
    props,
    attachTo: document.body,
    global: {
      plugins: [
        createPinia(),
        [VueQueryPlugin, { queryClient: new QueryClient() }],
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
        createRouter({
          history: createMemoryHistory(),
          routes: [{ path: '/', component: {} }],
        }),
      ],
    },
  });

it('lists the datasets of the catalog formats before the content and timeseries ones', () => {
  const ids = mountPicker()
    .findAll('[data-test^=dataset-option-]')
    .map((button) => button.attributes('data-test'));
  expect(ids).toEqual([
    'dataset-option-zebra',
    'dataset-option-accommodation',
    'dataset-option-museums',
  ]);
});

it('opens with the current distribution shown, highlighted and scrolled to', async () => {
  const picker = mountPicker({
    currentDatasetId: 'accommodation',
    currentDistributionId: 'accommodation.rooms',
  });
  await flushPromises();

  const current = picker.get(
    '[data-test="distribution-option-accommodation.rooms"]'
  );
  expect(current.attributes('aria-current')).toBe('true');
  expect(
    picker
      .get('[data-test=dataset-option-accommodation]')
      .attributes('aria-expanded')
  ).toBe('true');
  expect(
    picker.get<HTMLElement>('[data-test=dataset-picker-list]').element.scrollTop
  ).toBe(470);
});

it('expands a dataset in place and scrolls its group into view', async () => {
  const picker = mountPicker();
  const group = picker.get('[data-test=dataset-option-zebra]');
  expect(group.attributes('aria-expanded')).toBe('false');

  const item = group.element.closest('li')!;
  item.getBoundingClientRect = () =>
    ({ top: 350, height: 60, bottom: 410 }) as DOMRect;
  await group.trigger('click');
  await flushPromises();

  expect(group.attributes('aria-expanded')).toBe('true');
  expect(
    picker.find('[data-test="distribution-option-zebra.gtfs"]').exists()
  ).toBe(true);
  // The group ends at 410, in a view of 100
  expect(
    picker.get<HTMLElement>('[data-test=dataset-picker-list]').element.scrollTop
  ).toBe(310);
});
