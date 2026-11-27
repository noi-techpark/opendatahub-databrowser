// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import DatasetHeaderSelectDataset from './DatasetHeaderSelectDataset.vue';

const onScreen = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) =>
      Object.assign(new EventTarget(), { matches, media })
    )
  );

const mountTitle = () =>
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
      stubs: { teleport: true, DatasetPicker: true },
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
