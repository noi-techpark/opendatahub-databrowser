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
import { CatalogPage } from '../routeNames';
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
  providers: [],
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

// Opening a distribution reads it ahead for its page
vi.mock('../catalogApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchDistribution: vi.fn(() => new Promise(() => {})),
}));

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
          routes: [
            { path: '/', component: {} },
            {
              path: '/catalog/distributions/:distributionId',
              name: CatalogPage.TABLE,
              component: {},
            },
          ],
        }),
      ],
    },
  });

const search = async (picker: ReturnType<typeof mountPicker>, term: string) => {
  await picker.get('[data-test=dataset-picker-search]').setValue(term);
  await flushPromises();
};

const key = async (picker: ReturnType<typeof mountPicker>, name: string) => {
  await picker.get('[data-test=dataset-picker-search]').trigger('keydown', {
    key: name,
  });
  await flushPromises();
};

const activeText = (picker: ReturnType<typeof mountPicker>) => {
  const id = picker
    .get('[data-test=dataset-picker-search]')
    .attributes('aria-activedescendant');
  return id == null ? undefined : document.getElementById(id)?.textContent;
};

beforeEach(() => localStorage.clear());

it('pins the current distribution on top, opens its dataset and scrolls to it', async () => {
  const picker = mountPicker({
    currentDatasetId: 'accommodation',
    currentDistributionId: 'accommodation.rooms',
  });
  await flushPromises();
  // The row of its dataset is the active one, the focus in the search
  const input = picker.get('[data-test=dataset-picker-search]');
  expect(document.activeElement).toBe(input.element);
  expect(
    document
      .getElementById(input.attributes('aria-activedescendant')!)
      ?.closest('[data-test=dataset-option-accommodation]')
  ).not.toBeNull();
  expect(activeText(picker)).toContain('accommodation.rooms');
  const pinned = picker.get('[data-test=picker-current]');
  expect(picker.get('[data-test=picker-now-showing]').text()).toBe(
    'Now showing'
  );
  expect(pinned.text()).toContain('accommodation.rooms');
  expect(
    picker
      .get('[data-test=dataset-option-accommodation]')
      .attributes('aria-expanded')
  ).toBe('true');
  expect(
    picker.get<HTMLElement>('[data-test=dataset-picker-list]').element.scrollTop
  ).toBe(440);
  // Pinned again while searching
  await search(picker, 'zebra');
  expect(picker.find('[data-test=picker-current]').exists()).toBe(true);
});

it('lists a dataset of one distribution as a group, open on it when current', async () => {
  const picker = mountPicker({
    currentDatasetId: 'museums',
    currentDistributionId: 'museums.pois',
  });
  await flushPromises();
  const group = picker.get('[data-test=dataset-option-museums]');
  expect(group.attributes('aria-expanded')).toBe('true');
  expect(group.get('[data-test=picker-group-count]').text()).toBe('1');
  const child = group.get('[data-test="distribution-option-museums.pois"]');
  expect(child.attributes('aria-level')).toBe('2');
  expect(
    picker
      .get('[data-test=dataset-picker-search]')
      .attributes('aria-activedescendant')
  ).toBe(child.attributes('id'));
  expect(picker.get('[data-test=picker-current]').text()).toContain(
    'museums.pois'
  );
  await key(picker, 'ArrowLeft');
  expect(activeText(picker)).toContain('Museums');
  await key(picker, 'Enter');
  expect(group.attributes('aria-expanded')).toBe('false');
});

it('marks the found parts of a title, bold and underlined, never a fill', async () => {
  const picker = mountPicker();
  await search(picker, 'zebra.net');
  expect(
    picker
      .findAll('[data-test^="dataset-option-"]')
      .map((i) => i.attributes('data-test'))
  ).toEqual(['dataset-option-zebra']);
  const netex = picker.get('[data-test="distribution-option-zebra.netex"]');
  expect(netex.findAll('[data-test=highlight]').map((m) => m.text())).toEqual([
    'zebra.net',
  ]);
  expect(netex.get('[data-test=highlight]').classes()).toEqual(
    expect.arrayContaining(['font-bold', 'underline', 'bg-transparent'])
  );
  expect(netex.classes().some((c) => c.startsWith('bg-green'))).toBe(false);
  expect(
    picker.find('[data-test="distribution-option-zebra.gtfs"]').exists()
  ).toBe(false);
  expect(picker.get('[data-test=picker-group-count]').text()).toBe('1 of 2');
});

it('finds a distribution by every word of a search', async () => {
  const picker = mountPicker();
  await search(picker, 'accommodation rooms');
  expect(
    picker
      .find('[data-test="distribution-option-accommodation.rooms"]')
      .exists()
  ).toBe(true);
  expect(
    picker.find('[data-test="distribution-option-accommodation.all"]').exists()
  ).toBe(false);
});

it('keeps only the datasets and distributions a search found, each group open', async () => {
  const picker = mountPicker();
  await search(picker, 'rooms');
  expect(
    picker
      .findAll('[data-test^="dataset-option-"]')
      .map((group) => group.attributes('data-test'))
  ).toEqual(['dataset-option-accommodation']);
  expect(
    picker
      .get('[data-test=dataset-option-accommodation]')
      .attributes('aria-expanded')
  ).toBe('true');
  expect(
    picker
      .findAll('[data-test^="distribution-option-"]')
      .map((row) => row.attributes('data-test'))
  ).toEqual(['distribution-option-accommodation.rooms']);
});

it('folds and unfolds a group while searching', async () => {
  const picker = mountPicker();
  await search(picker, 'a');
  const group = () => picker.get('[data-test=dataset-option-accommodation]');
  expect(group().attributes('aria-expanded')).toBe('true');
  await group().get('[data-test=picker-group-header]').trigger('click');
  expect(group().attributes('aria-expanded')).toBe('false');
  expect(
    picker
      .find('[data-test="distribution-option-accommodation.rooms"]')
      .exists()
  ).toBe(false);
  await picker.get('[data-test=picker-expand-all]').trigger('click');
  expect(group().attributes('aria-expanded')).toBe('true');
  await picker.get('[data-test=picker-collapse-all]').trigger('click');
  expect(picker.findAll('[aria-expanded="true"][role=treeitem]')).toHaveLength(
    0
  );
});

it('lists the recent picks before a search, the current one apart', async () => {
  localStorage.setItem(
    'databrowser.recentDistributions',
    JSON.stringify(['zebra.gtfs', 'accommodation.rooms', 'museums.pois'])
  );
  const picker = mountPicker({
    currentDatasetId: 'accommodation',
    currentDistributionId: 'accommodation.rooms',
  });
  await flushPromises();
  const recent = picker.get('[data-test=picker-recent]');
  expect(
    recent
      .findAll('[data-test^="distribution-option-"]')
      .map((r) => r.attributes('data-test'))
  ).toEqual([
    'distribution-option-zebra.gtfs',
    'distribution-option-museums.pois',
  ]);
  await search(picker, 'zebra');
  expect(picker.find('[data-test=picker-recent]').exists()).toBe(false);
});

it('remembers a distribution opened as a recent pick', async () => {
  const picker = mountPicker();
  await picker
    .get('[data-test=dataset-option-zebra] [data-test=picker-group-header]')
    .trigger('click');
  await picker
    .get('[data-test="distribution-option-zebra.netex"]')
    .trigger('click');
  expect(
    JSON.parse(localStorage.getItem('databrowser.recentDistributions') ?? '[]')
  ).toEqual(['zebra.netex']);
  expect(picker.emitted('opened')).toEqual([['zebra.netex']]);
});

it('moves through the tree with the arrows, folds with Right and Left, opens with Enter', async () => {
  const picker = mountPicker();
  await flushPromises();
  await key(picker, 'ArrowDown');
  expect(activeText(picker)).toContain('Accommodation');
  await key(picker, 'ArrowRight');
  expect(
    picker
      .get('[data-test=dataset-option-accommodation]')
      .attributes('aria-expanded')
  ).toBe('true');
  await key(picker, 'ArrowRight');
  expect(activeText(picker)).toContain('accommodation.all');
  await key(picker, 'ArrowLeft');
  expect(activeText(picker)).toContain('Accommodation');
  await key(picker, 'ArrowLeft');
  expect(
    picker
      .get('[data-test=dataset-option-accommodation]')
      .attributes('aria-expanded')
  ).toBe('false');
  await key(picker, 'ArrowRight');
  await key(picker, 'ArrowDown');
  await key(picker, 'Enter');
  expect(picker.emitted('opened')).toEqual([['accommodation.all']]);
});

it('empties a search on Escape, and lets Escape close the selector from an empty one', async () => {
  const picker = mountPicker();
  await search(picker, 'zebra');
  const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
  let reachedOutside = false;
  document.body.addEventListener('keydown', () => (reachedOutside = true), {
    once: true,
  });
  picker.get('[data-test=dataset-picker-search]').element.dispatchEvent(escape);
  await flushPromises();
  expect(
    (
      picker.get('[data-test=dataset-picker-search]')
        .element as HTMLInputElement
    ).value
  ).toBe('');
  expect(reachedOutside).toBe(false);
});

it('keeps the tree to its items: groups own their distributions, only the current one is selected', async () => {
  const picker = mountPicker({
    currentDatasetId: 'accommodation',
    currentDistributionId: 'accommodation.rooms',
  });
  await flushPromises();
  const tree = picker.get('[role=tree]');
  for (const outside of [
    'picker-count',
    'picker-expand-all',
    'picker-now-showing',
  ]) {
    expect(tree.find(`[data-test=${outside}]`).exists()).toBe(false);
  }
  // Every child of the tree and of a group is a tree item
  for (const parent of [tree, ...picker.findAll('[role=group]')]) {
    const children = [...parent.element.children].flatMap((child) =>
      child.getAttribute('role') == null ? [...child.children] : [child]
    );
    expect(children.map((c) => c.getAttribute('role'))).toEqual(
      children.map(() => 'treeitem')
    );
  }
  const group = picker.get('[data-test=dataset-option-accommodation]');
  expect(group.find('[role=group]').exists()).toBe(true);
  expect(
    picker
      .findAll('[aria-selected="true"]')
      .map((row) => row.attributes('data-test'))
  ).toEqual([
    'distribution-option-accommodation.rooms',
    'distribution-option-accommodation.rooms',
  ]);
  expect(
    picker.get('[data-test=dataset-picker-search]').attributes('aria-expanded')
  ).toBe('true');
});

it('leaves Home and End to the search, and Left and Right too until a row is active', async () => {
  const picker = mountPicker();
  await search(picker, 'zebra');
  const input = picker.get('[data-test=dataset-picker-search]');
  for (const name of ['Home', 'End', 'ArrowLeft', 'ArrowRight']) {
    const event = new KeyboardEvent('keydown', { key: name, cancelable: true });
    input.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  }
  await key(picker, 'ArrowDown');
  const right = new KeyboardEvent('keydown', {
    key: 'ArrowRight',
    cancelable: true,
  });
  input.element.dispatchEvent(right);
  expect(right.defaultPrevented).toBe(true);
  // Typing hands the arrows back to the caret
  await input.trigger('input');
  expect(input.attributes('aria-activedescendant')).toBeUndefined();
});
