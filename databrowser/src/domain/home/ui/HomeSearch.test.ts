// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { AxiosError, AxiosHeaders } from 'axios';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import legacy from '../../catalog/__fixtures__/legacyUrls.catalog.json';
import { CatalogPage } from '../../catalog/routeNames';
import collectionsParking from '../__fixtures__/collections-parking.json';
import entries103 from '../__fixtures__/entries-103.json';
import entriesParking from '../__fixtures__/entries-parking.json';
import map from '../__fixtures__/map-datasets.json';
import HomeSearch from './HomeSearch.vue';

const api = vi.hoisted(() => ({
  entries: vi.fn(),
  collections: vi.fn(),
  summaries: vi.fn(),
}));

vi.mock('../../catalog/catalogApi', () => ({
  catalogGet: (path: string, params: { q: string }) =>
    path === '/entries' ? api.entries(params.q) : api.collections(params.q),
  fetchAllCatalogDatasetSummaries: () => api.summaries(),
  fetchAllCollectionSummaries: async () => [],
}));

const recorded: Record<string, unknown> = {
  '103': entries103,
  parking: entriesParking,
};

const empty = { items: [], pagenumber: 1, pagesize: 20, total: 0 };

const problem = (status: number, type?: string) =>
  new AxiosError('error', String(status), undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: type == null ? {} : { type },
  });

const busy = problem(503, 'https://opendatahub.com/problems/entries-busy');

const unavailable = problem(
  503,
  'https://opendatahub.com/problems/entries-unavailable'
);

let wrapper: VueWrapper;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  api.entries.mockReset();
  api.entries.mockImplementation(async (q: string) => recorded[q] ?? empty);
  api.collections.mockReset();
  api.collections.mockImplementation(async (q: string) =>
    q === 'parking' ? collectionsParking : empty
  );
  api.summaries.mockReset();
  api.summaries.mockResolvedValue([...legacy.items, ...map.items]);
});

afterEach(() => {
  wrapper.unmount();
  vi.useRealTimers();
});

const render = (modelValue = '') => {
  wrapper = mount(HomeSearch, {
    attachTo: document.body,
    props: {
      modelValue,
      'onUpdate:modelValue': (value: string) =>
        wrapper.setProps({ modelValue: value }),
    },
    global: {
      plugins: [
        createPinia(),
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
  return wrapper;
};

const input = () => wrapper.get('[data-test="home-search-input"]');

const settle = async () => {
  await vi.advanceTimersByTimeAsync(300);
  await flushPromises();
};

const type = async (text: string) => {
  await input().setValue(text);
  await settle();
};

const key = (name: string) => input().trigger('keydown', { key: name });

const groupTitles = () =>
  wrapper
    .findAll('[role="group"]')
    .map((group) => group.get('[role="presentation"]').text());

const optionTitles = (group: string) =>
  wrapper
    .findAll(`[data-test="home-search-option-${group}"]`)
    .map((option) => option.get('span').text());

const status = () =>
  wrapper.get('[data-test="home-search-results"] [role="status"]');

const active = () =>
  wrapper.find(`#${input().attributes('aria-activedescendant')}`);

describe('the debounce', () => {
  it('searches once for what was typed in a burst', async () => {
    render();
    await input().setValue('1');
    await vi.advanceTimersByTimeAsync(100);
    await input().setValue('10');
    await vi.advanceTimersByTimeAsync(100);
    await input().setValue('103');
    await vi.advanceTimersByTimeAsync(299);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(api.entries).not.toHaveBeenCalled();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([['103']]);
    expect(api.entries).toHaveBeenCalledTimes(1);
    expect(api.entries).toHaveBeenCalledWith('103');
  });

  it('searches at once on Enter', async () => {
    render();
    await input().setValue('103');
    await key('Enter');
    expect(wrapper.emitted('update:modelValue')).toEqual([['103']]);
  });

  it('clears the query without waiting', async () => {
    render('103');
    await input().setValue('1034');
    await wrapper.get('[data-test="home-search-clear"]').trigger('click');
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([['']]);
  });
});

describe('the grouping', () => {
  it('lists collections before entries, each group labelled', async () => {
    render();
    await type('parking');
    expect(groupTitles()).toEqual(['Collections', 'Datasets', 'Entries']);
    expect(optionTitles('entries')).toEqual([
      'BRENNERO NORD',
      'PAGANELLA OVEST',
    ]);
    expect(optionTitles('collections')).toEqual([
      'Parking stations',
      'Parking sensors',
    ]);
    const group = wrapper.get('[role="group"]');
    expect(wrapper.get(`#${group.attributes('aria-labelledby')}`).text()).toBe(
      'Collections'
    );
  });

  it('finds datasets by a part of their title or id', async () => {
    render();
    await type('netex');
    expect(optionTitles('datasets')).toEqual([
      'STA timetables (NeTEx Italian profile)',
    ]);
    await type('sta-public-transport.siri');
    expect(optionTitles('datasets')).toEqual([
      'STA estimated timetables (SIRI ET)',
      'STA situation exchange (SIRI SX)',
      'STA vehicle monitoring (SIRI VM)',
    ]);
  });

  it('tells the page which dataset was chosen', async () => {
    render();
    await type('netex');
    await wrapper
      .get('[data-test="home-search-option-datasets"]')
      .trigger('click');
    expect(wrapper.emitted('open-catalog-dataset')).toEqual([
      ['sta-public-transport.netex'],
    ]);
  });

  it('describes an entry by its code, kind and dataset', async () => {
    render();
    await type('103');
    const option = wrapper.get('[data-test="home-search-option-entries"]');
    expect(option.text()).toContain('P03 - Piazza Walther');
    expect(option.text()).toContain(
      '103 · ParkingStation · Parking stations, inventory'
    );
  });

  it('says when nothing matches', async () => {
    render();
    await type('zzz');
    expect(wrapper.get('[data-test="home-search-empty"]').text()).toContain(
      'zzz'
    );
    expect(wrapper.find('[role="option"]').exists()).toBe(false);
  });
});

describe('the keyboard path', () => {
  it('is a combobox controlling the listbox', async () => {
    render();
    expect(input().attributes('role')).toBe('combobox');
    expect(input().attributes('aria-expanded')).toBe('false');
    await type('103');
    expect(input().attributes('aria-expanded')).toBe('true');
    expect(
      wrapper.find(`#${input().attributes('aria-controls')}`).attributes('role')
    ).toBe('listbox');
  });

  it('moves through the options with the arrows, wrapping at the ends', async () => {
    render();
    await type('parking');
    await key('ArrowDown');
    expect(active().text()).toContain('Parking stations');
    expect(active().attributes('aria-selected')).toBe('true');
    await key('ArrowDown');
    expect(active().text()).toContain('Parking sensors');
    await key('ArrowUp');
    await key('ArrowUp');
    expect(active().text()).toContain('PAGANELLA OVEST');
    await key('ArrowDown');
    expect(active().text()).toContain('Parking stations');
  });

  it('jumps to the last and first option with End and Home', async () => {
    render();
    await type('parking');
    await key('ArrowDown');
    await key('End');
    expect(active().text()).toContain('PAGANELLA OVEST');
    await key('Home');
    expect(active().text()).toContain('Parking stations');
  });

  it('leaves Home and End to the caret while no option is active', async () => {
    render();
    await type('parking');
    const event = new KeyboardEvent('keydown', {
      key: 'Home',
      cancelable: true,
    });
    input().element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(input().attributes('aria-activedescendant')).toBeUndefined();
  });

  it('chooses the active option with Enter', async () => {
    render();
    await type('103');
    await key('ArrowDown');
    await key('Enter');
    expect(wrapper.emitted('select-entry')).toEqual([[entries103.items[0]]]);
    expect(input().attributes('aria-expanded')).toBe('false');
  });

  it('closes with Escape and keeps the text', async () => {
    render();
    await type('103');
    await key('Escape');
    expect(input().attributes('aria-expanded')).toBe('false');
    expect((input().element as HTMLInputElement).value).toBe('103');
  });

  it('clears with Escape once the list is closed', async () => {
    render();
    await type('103');
    await key('Escape');
    await key('Escape');
    expect((input().element as HTMLInputElement).value).toBe('');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['']);
  });
});

describe('the focus', () => {
  it('closes the list when the input loses the focus', async () => {
    render();
    (input().element as HTMLInputElement).focus();
    await type('103');
    (input().element as HTMLInputElement).blur();
    await flushPromises();
    expect(input().attributes('aria-expanded')).toBe('false');
  });

  it('closes the list when the focus goes outside', async () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    render();
    await type('103');
    await input().trigger('focusout', { relatedTarget: outside });
    expect(input().attributes('aria-expanded')).toBe('false');
    outside.remove();
  });

  it('keeps the focus in the input on a click inside the list', async () => {
    render();
    await type('103');
    const event = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    });
    wrapper.get('[role="presentation"]').element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('the entry index states', () => {
  it('hides the entries of an unavailable index without an error', async () => {
    api.entries.mockRejectedValue(unavailable);
    render();
    await type('parking');
    expect(groupTitles()).toEqual(['Collections', 'Datasets']);
    expect(wrapper.find('.text-hint-error').exists()).toBe(false);
    expect(
      wrapper.find('[data-test="home-search-entries-busy"]').exists()
    ).toBe(false);
  });

  it('offers a quiet retry while the index is busy', async () => {
    api.entries.mockRejectedValue(busy);
    render();
    await type('103');
    await vi.advanceTimersByTimeAsync(1000);
    await flushPromises();
    expect(
      wrapper.find('[data-test="home-search-entries-busy"]').exists()
    ).toBe(true);
    api.entries.mockResolvedValue(entries103);
    await wrapper
      .get('[data-test="home-search-entries-retry"]')
      .trigger('click');
    await flushPromises();
    expect(input().attributes('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(input().element);
    expect(optionTitles('entries')).toHaveLength(3);
    expect(
      wrapper.find('[data-test="home-search-entries-busy"]').exists()
    ).toBe(false);
  });

  it('announces a busy index instead of a count', async () => {
    api.entries.mockRejectedValue(busy);
    render();
    await type('zzz');
    await vi.advanceTimersByTimeAsync(1000);
    await flushPromises();
    expect(status().text()).toContain('The entry search is busy.');
    expect(status().text()).not.toContain('No entries');
  });

  it('says so when the entry search fails otherwise', async () => {
    api.entries.mockRejectedValue(problem(500));
    render();
    await type('103');
    expect(
      wrapper.find('[data-test="home-search-entries-failed"]').exists()
    ).toBe(true);
  });
});

describe('the collection search', () => {
  it('says so when it fails', async () => {
    api.collections.mockRejectedValue(problem(500));
    render();
    // The collection search retries once
    await type('parking');
    await vi.advanceTimersByTimeAsync(5000);
    await flushPromises();
    expect(
      wrapper.find('[data-test="home-search-collections-failed"]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-test="home-search-empty"]').exists()).toBe(
      false
    );
  });

  it('says a text over 200 characters is too long to search', async () => {
    render();
    await type('a'.repeat(201));
    expect(api.collections).not.toHaveBeenCalled();
    expect(wrapper.find('[data-test="home-search-too-long"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test="home-search-empty"]').exists()).toBe(
      false
    );
  });
});

describe('the announcement', () => {
  it('counts the results', async () => {
    render();
    await type('103');
    expect(wrapper.get('span[role="status"]').text()).toBe('3 results');
  });

  it('puts the notes in a live region', async () => {
    render();
    await type('zzz');
    expect(status().text()).toContain('No entries or collections match');
  });
});

describe('a pasted URL', () => {
  it('says it is being looked up while the catalog loads', async () => {
    api.summaries.mockReturnValue(new Promise(() => undefined));
    render();
    await type(
      'https://tourism.api.opendatahub.com/v1/Accommodation/abc?source=lts'
    );
    expect(wrapper.get('[data-test="home-search-url-state"]').text()).toBe(
      'Looking up the URL in the catalog…'
    );
  });

  it('says when the catalog cannot be read to look it up', async () => {
    api.summaries.mockRejectedValue(new Error('offline'));
    render();
    await type(
      'https://tourism.api.opendatahub.com/v1/Accommodation/abc?source=lts'
    );
    // The summaries retry once
    await vi.advanceTimersByTimeAsync(5000);
    await flushPromises();
    expect(wrapper.get('[data-test="home-search-url-state"]').text()).toBe(
      'The catalog could not be read, so the URL cannot be looked up.'
    );
  });

  it('opens a record of the dataset serving it', async () => {
    render();
    await type(
      'https://tourism.api.opendatahub.com/v1/Accommodation/abc?source=lts'
    );
    expect(groupTitles()).toEqual(['Pasted URL']);
    expect(wrapper.get('[data-test="home-search-url-hint"]').text()).toBe(
      'Opens the record in its dataset.'
    );
    expect(api.entries).not.toHaveBeenCalled();
    expect(api.collections).not.toHaveBeenCalled();
    await key('ArrowDown');
    await key('Enter');
    expect(wrapper.emitted('open-location')).toEqual([
      [
        {
          name: CatalogPage.RECORD,
          params: {
            catalogDatasetId: 'accommodation.lts',
            recordId: 'abc',
          },
          query: {},
        },
      ],
    ]);
  });

  it('lets the user choose among the datasets serving it', async () => {
    render();
    await type(
      'https://gtfs.api.opendatahub.com/v1/realtime/sta-time-tables/trip-updates'
    );
    expect(wrapper.get('[data-test="home-search-url-hint"]').text()).toBe(
      'More than one dataset serves this URL: choose one.'
    );
    const options = wrapper.findAll('[data-test="home-search-option-url"]');
    expect(options.map((o) => o.findAll('span')[1].text())).toEqual([
      'sta-public-transport.gtfs-rt-trip-updates-json',
      'sta-public-transport.gtfs-rt-trip-updates-protobuf',
    ]);
    await options[1].trigger('click');
    expect(wrapper.emitted('open-location')).toEqual([
      [
        {
          name: CatalogPage.TABLE,
          params: {
            catalogDatasetId:
              'sta-public-transport.gtfs-rt-trip-updates-protobuf',
          },
          query: {},
        },
      ],
    ]);
  });

  it('shows a live feed on the map', async () => {
    render();
    await type(
      'https://siri.api.opendatahub.com/v1/rest/vm?datasetId=SAD-trains'
    );
    expect(wrapper.get('[data-test="home-search-url-hint"]').text()).toBe(
      'Shows its vehicles live on the map.'
    );
    await wrapper.get('[data-test="home-search-option-url"]').trigger('click');
    expect(wrapper.emitted('show-live')).toEqual([
      ['sta-public-transport.siri-vm'],
    ]);
  });

  it('says when no dataset serves it', async () => {
    render();
    await type('https://unknown.example/v1/things');
    expect(wrapper.get('[data-test="home-search-url-state"]').text()).toBe(
      'No dataset of the catalog serves this URL.'
    );
    expect(wrapper.find('[data-test="home-search-empty"]').exists()).toBe(
      false
    );
  });
});

it('opens a collection', async () => {
  render();
  await type('parking');
  await wrapper
    .findAll('[data-test="home-search-option-collections"]')[1]
    .trigger('click');
  expect(wrapper.emitted('open-collection')).toEqual([['parking-sensors']]);
});

it('keeps what is typed when its own query comes back', async () => {
  render();
  await input().setValue('10');
  await settle();
  await input().setValue('103');
  await wrapper.setProps({ modelValue: '10' });
  expect((input().element as HTMLInputElement).value).toBe('103');
});

it('keeps what is typed when its query comes back trimmed', async () => {
  render();
  await type('103 ');
  await wrapper.setProps({ modelValue: '103' });
  expect((input().element as HTMLInputElement).value).toBe('103 ');
});

it('takes a query set from outside', async () => {
  render('103');
  await wrapper.setProps({ modelValue: 'parking' });
  expect((input().element as HTMLInputElement).value).toBe('parking');
});
