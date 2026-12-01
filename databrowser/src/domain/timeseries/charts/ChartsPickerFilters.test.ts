// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, expect, it } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import ChartsPickerFilters from './ChartsPickerFilters.vue';

const distributions = [
  { id: 'parking-stations.latest', title: 'Parking stations, latest' },
  {
    id: 'parking-stations.sbb.timeseries',
    title: 'Parking stations by SBB, timeseries',
  },
  { id: 'weather-stations.eurac.timeseries', title: 'Weather by EURAC' },
];

let wrapper: ReturnType<typeof mountFilters>;

const mountFilters = () =>
  mount(ChartsPickerFilters, {
    attachTo: document.body,
    props: {
      picker: { activeOnly: false, target: 'auto', offset: 0, q: 'zzz' },
      panels: [],
      distributions,
      distributionId: 'parking-stations.latest',
    },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });

afterEach(() => wrapper.unmount());

const input = () =>
  wrapper.get<HTMLInputElement>(
    '[data-test="charts-picker-distribution"] input'
  );

it('shows the listed distribution in the combobox', () => {
  wrapper = mountFilters();
  expect(input().element.value).toBe('Parking stations, latest');
});

it('finds a distribution by its id, and chooses it', async () => {
  wrapper = mountFilters();
  await input().setValue('sbb.time');
  await flushPromises();

  const options = wrapper.findAll('[role="option"]');
  expect(options).toHaveLength(1);
  expect(options[0].text()).toContain('parking-stations.sbb.timeseries');

  await options[0].trigger('mousedown', { button: 0 });
  await flushPromises();
  expect(wrapper.emitted('update')).toEqual([
    [{ distribution: 'parking-stations.sbb.timeseries' }],
  ]);
});

it('finds a distribution by a part of its title', async () => {
  wrapper = mountFilters();
  await input().setValue('eurac');
  await flushPromises();
  expect(
    wrapper.findAll('[role="option"]').map((o) => o.attributes('data-test'))
  ).toEqual(['option-weather-stations.eurac.timeseries']);
});

it('keeps the search button as tall as the search field', () => {
  wrapper = mountFilters();
  const form = wrapper.get('form[role="search"]');
  expect(form.classes()).toContain('items-stretch');
});

it('gives the Add to select the height of the distribution field', () => {
  wrapper = mountFilters();
  expect(
    wrapper.get('[data-test="charts-picker-target"] button').classes()
  ).toContain('min-h-10');
  expect(input().classes()).toContain('h-10');
});
