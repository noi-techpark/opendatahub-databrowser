// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { provideLinkComponent } from 'opendatahub-vue-design';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router';
import { discoveryUrl, helpEmail, howToUrl, websiteUrl } from '@/config/utils';
import { useAuth } from '@/domain/auth/store/auth';
import en from '@/locales/en.json';
import AppLayout from './AppLayout.vue';

const signIn = vi.hoisted(() => ({
  init: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  accountUrl: () => 'https://kc/account',
}));

vi.mock('@/domain/auth/keycloak', () => ({ signIn }));

vi.mock('@/config/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/utils')>()),
  consoleUrl: 'https://console.example.org',
}));

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

// A token keycloak hands out, with the name the avatar shows
const token = () =>
  `${btoa('{"alg":"none"}')}.${btoa(JSON.stringify({ name: 'Ada Lovelace' }))}.`;

const render = async ({
  fill = false,
  signedIn = false,
}: { fill?: boolean; signedIn?: boolean } = {}) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }],
  });
  await router.push('/catalog/distributions/parking-stations.inventory');
  const pinia = createPinia();
  setActivePinia(pinia);
  const auth = useAuth();
  auth.signIn = 'available';
  if (signedIn) auth.authenticate(token());
  const page = defineComponent({
    setup() {
      provideLinkComponent(RouterLink);
      return () => h(AppLayout, { fill }, () => h('p', 'Page'));
    },
  });
  const wrapper = mount(page, {
    attachTo: document.body,
    global: {
      plugins: [
        router,
        pinia,
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
        [VueQueryPlugin, { queryClient: new QueryClient() }],
      ],
    },
  });
  await flushPromises();
  return wrapper;
};

const openMenu = async (wrapper: Awaited<ReturnType<typeof render>>) => {
  await wrapper.get('header button[aria-haspopup="dialog"]').trigger('click');
  await flushPromises();
  return document.body.querySelector<HTMLElement>('[role="dialog"]')!;
};

const linkTexts = (root: ParentNode) =>
  [...root.querySelectorAll('a')].map((a) => [
    a.textContent?.trim(),
    a.getAttribute('href'),
  ]);

describe('the site header', () => {
  it.each([false, true])(
    'spans the page with its gutters, fill %s',
    async (fill) => {
      const wrapper = await render({ fill });
      const bar = wrapper.get('header[data-odh-header] > div');
      expect(bar.classes()).toEqual(
        expect.arrayContaining(['w-full', 'px-4', 'sm:px-6', 'lg:px-10'])
      );
    }
  );

  it('leads to the datasets in discovery and to the databrowser pages', async () => {
    const nav = (await render()).get('header nav');
    expect(linkTexts(nav.element)).toEqual([
      ['Datasets', discoveryUrl],
      ['About', '/about'],
      ['How To', howToUrl],
    ]);
  });

  it('names the product as discovery does and leads home and to the Open Data Hub site', async () => {
    const header = (await render()).get('header');
    const wordmark = header.get('a[href="/"]');
    expect(wordmark.findAll('span').map((s) => s.text())).toEqual([
      'Open Data Hub',
      'Data Browser',
    ]);
    expect(header.get(`a[href="${websiteUrl}"] img`).attributes('alt')).toBe(
      'Open Data Hub'
    );
  });

  it('sends a request by mail, with its subject, as the other apps do', async () => {
    const request = (await render())
      .findAll('header a')
      .find((a) => a.text() === 'Send a request')!;
    expect(request.attributes('href')).toBe(
      `mailto:${helpEmail}?subject=Open%20Data%20Hub%20request`
    );
  });

  it('offers Log in and Register to a visitor, and no console', async () => {
    const wrapper = await render();
    const buttons = wrapper.findAll('header button').map((b) => b.text());
    expect(buttons).toEqual(expect.arrayContaining(['Log in', 'Register']));
    expect(wrapper.find('[data-test="header-console"]').exists()).toBe(false);

    await wrapper
      .findAll('header button')
      .find((b) => b.text() === 'Log in')!
      .trigger('click');
    expect(signIn.login).toHaveBeenCalledOnce();
  });

  it('shows a signed-in person the avatar and the console instead of Log in', async () => {
    const wrapper = await render({ signedIn: true });
    const header = wrapper.get('header');
    expect(header.text()).toContain('Account: Ada Lovelace');
    expect(header.text()).toContain('AL');
    expect(header.text()).not.toContain('Log in');
    expect(header.get('[data-test="header-console"]').attributes('href')).toBe(
      'https://console.example.org'
    );
  });

  it('puts the entries in the menu at phone width', async () => {
    const menu = await openMenu(await render({ signedIn: true }));
    expect(linkTexts(menu)).toEqual(
      expect.arrayContaining([
        ['Datasets', discoveryUrl],
        ['Console', 'https://console.example.org'],
        ['Send a request', expect.stringMatching(/^mailto:/)],
      ])
    );
    menu
      .querySelector<HTMLButtonElement>('[data-test="header-sign-out"]')!
      .click();
    expect(signIn.logout).toHaveBeenCalledOnce();
  });

  it('puts Log in and Register in the menu of a visitor', async () => {
    const menu = await openMenu(await render());
    const buttons = [...menu.querySelectorAll('button')].map((b) =>
      b.textContent?.trim()
    );
    expect(buttons).toEqual(expect.arrayContaining(['Log in', 'Register']));
    expect(menu.querySelector('[data-test="header-console"]')).toBeNull();
  });
});

describe('the frame', () => {
  it('ends a text page with the footer and lets it grow', async () => {
    const wrapper = await render();
    expect(wrapper.find('main#main').text()).toBe('Page');
    expect(wrapper.find('[data-test="link-to-home-page"]').exists()).toBe(true);
    expect(wrapper.get('main').classes()).not.toContain('min-h-0');
  });

  it('gives a fill page the window below the header, without the footer', async () => {
    const wrapper = await render({ fill: true });
    expect(wrapper.find('[data-test="link-to-home-page"]').exists()).toBe(
      false
    );
    expect(wrapper.classes()).toContain('h-dvh');
    expect(wrapper.get('main').classes()).toEqual(
      expect.arrayContaining(['flex', 'flex-col', 'min-h-0'])
    );
  });
});
