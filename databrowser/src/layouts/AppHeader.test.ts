// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { describe, expect, it } from 'vitest';
import en from '@/locales/en.json';
import AppHeader from './AppHeader.vue';

const render = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }],
  });
  await router.push(path);
  return mount(AppHeader, {
    props: { isMenuOpen: false },
    global: {
      plugins: [
        router,
        createPinia(),
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
      stubs: { MenuItems: true },
    },
  });
};

describe('the app bar', () => {
  it.each(['/', '/catalog/distributions/parking-stations.latest', '/charts'])(
    'is as wide as the page on %s, so the logo sits where the page starts',
    async (path) => {
      const bar = await render(path);
      expect(bar.find('.m-auto').classes()).toContain('w-full');
    }
  );

  it('keeps the width of the content on a text page', async () => {
    const bar = await render('/about');
    expect(bar.find('.m-auto').classes()).toContain('xl:w-default');
  });
});
