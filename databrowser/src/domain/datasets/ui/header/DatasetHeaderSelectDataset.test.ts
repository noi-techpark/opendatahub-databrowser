// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import CollectionPicker from '@/domain/catalog/ui/CollectionPicker.vue';
import CollectionTree from '@/domain/catalog/ui/CollectionTree.vue';
import DatasetHeaderSelectDataset from './DatasetHeaderSelectDataset.vue';

vi.mock('@/domain/catalog/useCollectionOptions', () => ({
  useCollectionOptions: () => ({
    options: ref([]),
    isLoading: ref(false),
    error: ref(undefined),
  }),
}));

const onScreen = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) =>
      Object.assign(new EventTarget(), { matches, media })
    )
  );

const mountTitle = (
  stubs: Record<string, boolean> = { CollectionPicker: true }
) =>
  mount(DatasetHeaderSelectDataset, {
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
      stubs: { teleport: true, ...stubs },
    },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

it('lets a long title shrink on a phone, so the info button stays on screen', () => {
  onScreen(true);
  expect(mountTitle().get('div').classes()).toContain('min-w-0');
});

it('keeps the fixed width of a wider screen as it was', () => {
  onScreen(false);
  expect(mountTitle().get('div').classes()).not.toContain('min-w-0');
});

it('opens the selector the page that chooses data shows, its tree in a popover', async () => {
  onScreen(false);
  const title = mountTitle({});
  await title.get('[data-test="dataset-selector"]').trigger('click');
  await flushPromises();
  const picker = title.findComponent(CollectionPicker);
  expect(picker.exists()).toBe(true);
  expect(picker.classes()).toContain('max-h-[29rem]');
  expect(picker.findComponent(CollectionTree).exists()).toBe(true);
});
