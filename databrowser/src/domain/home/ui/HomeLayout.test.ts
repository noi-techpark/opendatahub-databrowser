// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { h } from 'vue';
import { i18n } from '../__fixtures__/homeHarness';
import HomeLayout from './HomeLayout.vue';

const mountLayout = () =>
  mount(HomeLayout, {
    props: { summary: '2 layers on the map' },
    slots: {
      default: () => h('div', { 'data-test': 'map-slot' }),
      rail: () => h('div', { 'data-test': 'rail-slot' }),
      switch: () => h('nav', { 'data-test': 'switch-slot' }),
      search: () => h('input', { 'data-test': 'search-slot' }),
    },
    global: { plugins: [i18n()] },
  });

it('places the switch, the search, the rail and the map', () => {
  const layout = mountLayout();
  for (const part of ['map', 'rail', 'switch', 'search'])
    expect(layout.find(`[data-test="${part}-slot"]`).exists()).toBe(true);
});

it('says what is on the map on the closed sheet of a phone', () => {
  const toggle = mountLayout().get('[data-test="home-sheet-toggle"]');
  expect(toggle.text()).toContain('2 layers on the map');
  expect(toggle.attributes('aria-expanded')).toBe('false');
});

it('opens the sheet of a phone onto the rail', async () => {
  const layout = mountLayout();
  const toggle = layout.get('[data-test="home-sheet-toggle"]');
  const rail = layout.get('[data-test="home-rail-area"]');
  expect(rail.classes()).toContain('max-md:hidden');
  await toggle.trigger('click');
  expect(toggle.attributes('aria-expanded')).toBe('true');
  expect(toggle.attributes('aria-controls')).toBe(rail.attributes('id'));
  expect(rail.classes()).not.toContain('max-md:hidden');
});

it('opens the sheet when the page asks for it', async () => {
  const layout = mountLayout();
  const rail = layout.get('[data-test="home-rail-area"]');
  expect(rail.classes()).toContain('max-md:hidden');
  await layout.setProps({ railOpen: true });
  expect(rail.classes()).not.toContain('max-md:hidden');
});
