// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { describe, expect, it } from 'vitest';
import { discoveryUrl } from '@/config/utils';
import en from '@/locales/en.json';
import MenuItems from './MenuItems.vue';

describe('the header menu', () => {
  it('leads to the datasets in discovery, as the other Open Data Hub apps do, and no more to the charts', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }],
    });
    await router.push('/');
    const menu = mount(MenuItems, {
      global: {
        plugins: [
          router,
          createPinia(),
          createI18n({ legacy: false, locale: 'en', messages: { en } }),
        ],
        stubs: { MenuUserSection: true },
      },
    });
    const datasets = menu.get('[data-test="menu-datasets"]');
    expect(datasets.text()).toBe('Datasets');
    expect(datasets.attributes('href')).toBe(discoveryUrl);
    expect(datasets.attributes('target')).toBeUndefined();
    expect(menu.find('[data-test="menu-charts"]').exists()).toBe(false);
    expect(menu.findAll('a').map((a) => a.text())).not.toContain('Charts');
  });
});
