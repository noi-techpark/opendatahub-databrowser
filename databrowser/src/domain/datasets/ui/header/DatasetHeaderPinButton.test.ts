// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { computed, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import DatasetHeaderPinButton from './DatasetHeaderPinButton.vue';

const state = vi.hoisted(() => ({
  consoleUrl: '',
  isTableView: true,
  dataset: undefined as
    { detail: Record<string, { title: string }> } | undefined,
  distribution: undefined as
    { id: string; detail: Record<string, { title: string }> } | undefined,
  configTitle: undefined as string | undefined,
}));

vi.mock('@/config/utils', () => ({
  get consoleUrl() {
    return state.consoleUrl;
  },
}));

vi.mock('../../view/store/datasetViewStore', () => ({
  useDatasetViewStore: () => ({ isTableView: ref(state.isTableView) }),
}));

vi.mock('@/domain/catalog/catalogContextStore', () => ({
  useCatalogContextStore: () => ({
    dataset: ref(state.dataset),
    distribution: ref(state.distribution),
  }),
}));

vi.mock('../../config/store/datasetBaseInfoStore', () => ({
  useDatasetBaseInfoStore: () => ({
    description: ref(
      state.configTitle ? { title: state.configTitle } : undefined
    ),
  }),
}));

vi.mock('@/domain/user/userSettings', () => ({
  useUserSettings: () => ({
    getUserSettingRef: () => computed(() => 'en'),
  }),
}));

const consoleOrigin = 'https://console.opendatahub.com';

const decode = (href: string) => {
  const params = new URLSearchParams(new URL(href).hash.slice(1));
  const binary = atob(
    params.get('payload')!.replace(/-/g, '+').replace(/_/g, '/')
  );
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as {
    label: string;
    url: string;
  };
};

const mountAt = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
  });
  await router.push(path);
  await router.isReady();
  const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: { en },
  });
  const wrapper = mount(DatasetHeaderPinButton, {
    global: { plugins: [router, i18n] },
  });
  return { wrapper, router };
};

describe('DatasetHeaderPinButton', () => {
  beforeEach(() => {
    state.consoleUrl = consoleOrigin;
    state.isTableView = true;
    state.dataset = { detail: { en: { title: 'Accommodations' } } };
    state.distribution = {
      id: 'accommodations.rooms',
      detail: { en: { title: 'Rooms' } },
    };
    state.configTitle = undefined;
  });

  it('is hidden without a console URL', async () => {
    state.consoleUrl = '';
    const { wrapper } = await mountAt('/catalog/distributions/a.b');
    expect(wrapper.find('[data-test="pin-to-dashboard"]').exists()).toBe(false);
  });

  it('is hidden outside the table view', async () => {
    state.isTableView = false;
    const { wrapper } = await mountAt('/catalog/distributions/a.b');
    expect(wrapper.find('[data-test="pin-to-dashboard"]').exists()).toBe(false);
  });

  it('links to the console in a new tab with the current location', async () => {
    const path =
      '/catalog/distributions/a.b?rawfilter=eq(Active,true)&rawsort=Shortname&searchfilter=hotel&language=de&pagenumber=2&pagesize=50#top';
    const { wrapper } = await mountAt(path);
    const anchor = wrapper.find('a');
    expect(anchor.attributes('target')).toBe('_blank');
    expect(anchor.attributes('rel')).toBe('noopener');
    expect(anchor.attributes('aria-label')).toBe(
      en.datasets.header.pinToDashboardNewTab
    );
    expect(anchor.attributes('href')!.startsWith(`${consoleOrigin}/pin#`)).toBe(
      true
    );
    expect(decode(anchor.attributes('href')!)).toEqual({
      label: 'Accommodations – Rooms',
      url: window.location.origin + path,
    });
  });

  it('follows the route when filters change', async () => {
    const { wrapper, router } = await mountAt('/catalog/distributions/a.b');
    await router.push('/catalog/distributions/a.b?rawfilter=eq(X,1)');
    expect(decode(wrapper.find('a').attributes('href')!).url).toBe(
      `${window.location.origin}/catalog/distributions/a.b?rawfilter=eq(X,1)`
    );
  });

  it('labels the pin with the dataset title alone when the distribution has the same one', async () => {
    state.distribution = {
      id: 'accommodations.main',
      detail: { en: { title: 'Accommodations' } },
    };
    const { wrapper } = await mountAt('/catalog/distributions/a.b');
    expect(decode(wrapper.find('a').attributes('href')!).label).toBe(
      'Accommodations'
    );
  });

  it('labels the pin with the distribution title when the dataset has none', async () => {
    state.dataset = undefined;
    const { wrapper } = await mountAt('/catalog/distributions/a.b');
    expect(decode(wrapper.find('a').attributes('href')!).label).toBe('Rooms');
  });

  it('labels a legacy route with the title of the config', async () => {
    state.dataset = undefined;
    state.distribution = undefined;
    state.configTitle = 'Accommodation';
    const { wrapper } = await mountAt('/dataset/table/tourism/Accommodation');
    expect(decode(wrapper.find('a').attributes('href')!).label).toBe(
      'Accommodation'
    );
  });

  it('falls back to the last path segment of a legacy route without any title', async () => {
    state.dataset = undefined;
    state.distribution = undefined;
    const { wrapper } = await mountAt('/dataset/table/tourism/Accommodation');
    expect(decode(wrapper.find('a').attributes('href')!).label).toBe(
      'Accommodation'
    );
  });

  it('pins the path without a trailing slash and keeps query and hash', async () => {
    const { wrapper } = await mountAt(
      '/catalog/distributions/a.b/?rawfilter=eq(X,1)&pagenumber=2#top'
    );
    expect(decode(wrapper.find('a').attributes('href')!).url).toBe(
      `${window.location.origin}/catalog/distributions/a.b?rawfilter=eq(X,1)&pagenumber=2#top`
    );
  });

  it('is unavailable, focusable and explained when the view is too long to pin', async () => {
    const { wrapper } = await mountAt(
      `/catalog/distributions/a.b?rawfilter=${'x'.repeat(50000)}`
    );
    expect(wrapper.find('a').exists()).toBe(false);
    const button = wrapper.find('button');
    expect(button.attributes('aria-disabled')).toBe('true');
    expect(button.attributes('disabled')).toBeUndefined();
    expect(button.attributes('aria-label')).toBe(
      en.datasets.header.pinToDashboard
    );
    const description = wrapper.find(
      `#${CSS.escape(button.attributes('aria-describedby')!)}`
    );
    expect(description.text()).toBe(en.datasets.header.pinTooLong);
    expect(description.classes()).toContain('md:not-sr-only');
  });
});
