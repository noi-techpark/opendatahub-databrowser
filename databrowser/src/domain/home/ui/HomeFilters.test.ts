// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { DOMWrapper, enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { i18n, layerFiltersStub } from '../__fixtures__/homeHarness';
import HomeFilters from './HomeFilters.vue';

vi.mock('opendatahub-vue-design/map', async (importOriginal) => ({
  ...(await importOriginal<typeof import('opendatahub-vue-design/map')>()),
  MapLayerFilters: (await import('../__fixtures__/homeHarness'))
    .layerFiltersStub,
}));

enableAutoUnmount(afterEach);

const mountFilters = (phone: boolean) =>
  mount(HomeFilters, {
    attachTo: document.body,
    props: { layers: [], phone, modelValue: {} },
    global: { plugins: [i18n()] },
  });

// On a phone the sheet is teleported to the body
const sheet = () =>
  new DOMWrapper(document.querySelector('[data-test="home-filters"]')!);

const closer = () =>
  document.querySelector<HTMLElement>('[data-test="home-filters-close"]');

async function openSheet(wrapper: ReturnType<typeof mountFilters>) {
  await wrapper.get('[data-test="home-filters-open"]').trigger('click');
  await nextTick();
  await nextTick();
}

it('shows the panel in place on a desktop', () => {
  const wrapper = mountFilters(false);
  expect(wrapper.find('[data-test="home-filters-open"]').exists()).toBe(false);
  expect(sheet().isVisible()).toBe(true);
  expect(sheet().attributes('role')).toBeUndefined();
});

it('keeps the panel mounted behind a closed sheet on a phone', () => {
  const wrapper = mountFilters(true);
  expect(sheet().isVisible()).toBe(false);
  expect(wrapper.findComponent(layerFiltersStub).exists()).toBe(true);
});

it('opens a modal sheet with the focus on its close button', async () => {
  const wrapper = mountFilters(true);
  await openSheet(wrapper);
  expect(sheet().attributes('aria-modal')).toBe('true');
  expect(document.activeElement).toBe(closer());
});

it('closes on Escape from anywhere and returns the focus to its button', async () => {
  const wrapper = mountFilters(true);
  await openSheet(wrapper);
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
  );
  await nextTick();
  await nextTick();
  expect(sheet().isVisible()).toBe(false);
  expect(document.activeElement).toBe(
    wrapper.get('[data-test="home-filters-open"]').element
  );
});

it('keeps Tab inside the open sheet', async () => {
  const wrapper = mountFilters(true);
  await openSheet(wrapper);
  const last = document.querySelector<HTMLElement>(
    '[data-test="layer-filters-button"]'
  )!;
  last.focus();
  last.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
  );
  expect(document.activeElement).toBe(closer());
});

it('steps over a hidden control at the end of the sheet', async () => {
  const wrapper = mountFilters(true);
  await openSheet(wrapper);
  const hidden = document.createElement('button');
  hidden.style.display = 'none';
  sheet().element.append(hidden);
  const last = document.querySelector<HTMLElement>(
    '[data-test="layer-filters-button"]'
  )!;
  last.focus();
  last.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
  );
  expect(document.activeElement).toBe(closer());
});

it('covers the whole page behind the open sheet', async () => {
  const wrapper = mountFilters(true);
  await openSheet(wrapper);
  const backdrop = document.querySelector(
    '[data-test="home-filters-backdrop"]'
  );
  expect(backdrop?.parentElement).toBe(document.body);
  expect(backdrop?.className).toContain('inset-0');
});

it('names the attributes it knows', () => {
  expect(
    mountFilters(false).findComponent(layerFiltersStub).props('names')
  ).toMatchObject({ active: 'Active', route_short_name: 'Line' });
});
