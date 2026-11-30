// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, expect, it } from 'vitest';
import type { ComboboxOption } from './filterOptions';
import SelectCombobox from './SelectCombobox.vue';

const options: ComboboxOption[] = [
  {
    value: 'parking-stations.sbb.timeseries',
    label: 'Parking stations by SBB, timeseries',
    detail: 'parking-stations.sbb.timeseries',
  },
  {
    value: 'weather.timeseries',
    label: 'Weather',
    detail: 'weather.timeseries',
  },
  { value: 'netex', label: 'NeTEx', hint: '12' },
];

let wrapper: ReturnType<typeof mountSelect>;

const mountSelect = (modelValue?: string) =>
  mount(SelectCombobox, {
    attachTo: document.body,
    props: {
      modelValue,
      options,
      label: 'Distribution',
      noResults: 'No distribution matches.',
    },
  });

afterEach(() => wrapper.unmount());

const input = () => wrapper.get<HTMLInputElement>('input');

const type = async (text: string) => {
  await input().setValue(text);
  await flushPromises();
};

const shown = () =>
  wrapper.findAll('[role="option"]').map((o) => o.attributes('data-test'));

it('shows the chosen option and lists all of them when opened', async () => {
  wrapper = mountSelect('weather.timeseries');
  expect(input().element.value).toBe('Weather');
  await wrapper.get('button').trigger('click');
  await flushPromises();
  expect(shown()).toHaveLength(3);
});

it('narrows the list by title and by id as it is typed', async () => {
  wrapper = mountSelect();
  await type('sbb.timeseries');
  expect(shown()).toEqual(['option-parking-stations.sbb.timeseries']);
  await type('wea');
  expect(shown()).toEqual(['option-weather.timeseries']);
});

it('says when nothing matches', async () => {
  wrapper = mountSelect();
  await type('zzz');
  expect(shown()).toEqual([]);
  expect(wrapper.text()).toContain('No distribution matches.');
});

it('chooses an option', async () => {
  wrapper = mountSelect();
  await type('netex');
  await wrapper.get('[role="option"]').trigger('mousedown', { button: 0 });
  await flushPromises();
  expect(wrapper.emitted('update:modelValue')).toEqual([['netex']]);
});
