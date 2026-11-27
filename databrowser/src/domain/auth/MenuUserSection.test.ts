// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import MenuUserSection from './MenuUserSection.vue';
import { useAuth } from './store/auth';

const signIn = vi.hoisted(() => ({
  init: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  accountUrl: () => 'https://kc/account',
}));

vi.mock('./keycloak', () => ({ signIn }));

enableAutoUnmount(beforeEach);

const queryClient = new QueryClient();

const render = () => {
  const pinia = createPinia();
  setActivePinia(pinia);
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } });
  return mount(MenuUserSection, {
    global: { plugins: [pinia, i18n, [VueQueryPlugin, { queryClient }]] },
  });
};

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  signIn.init.mockReset();
});

it('offers login and register while Keycloak initialises', async () => {
  const wrapper = render();
  expect(wrapper.find('[data-test="sign-in-anonymous"]').exists()).toBe(true);

  await wrapper.findAll('button')[0].trigger('click');
  expect(signIn.login).toHaveBeenCalledOnce();
});

it('offers login and register once Keycloak is available', async () => {
  const wrapper = render();
  useAuth().signIn = 'available';
  await wrapper.vm.$nextTick();

  expect(wrapper.text()).toContain('Login');
  expect(wrapper.text()).toContain('Register');
});

it('shows the profile and logout of a signed-in person', async () => {
  const wrapper = render();
  const auth = useAuth();
  auth.signIn = 'available';
  auth.isAuthenticated = true;
  await wrapper.vm.$nextTick();

  expect(
    wrapper.find('[data-test="user-profile-link"]').attributes('href')
  ).toBe('https://kc/account');
  await wrapper.find('[data-test="user-profile-logout"]').trigger('click');
  expect(signIn.logout).toHaveBeenCalledOnce();
});

it('offers a retry that runs the init again when Keycloak was unreachable', async () => {
  const wrapper = render();
  useAuth().signIn = 'unavailable';
  await wrapper.vm.$nextTick();

  expect(wrapper.text()).not.toContain('Register');
  await wrapper.find('[data-test="sign-in-retry"]').trigger('click');
  expect(signIn.init).toHaveBeenCalledOnce();
});

it('refetches the queries when the retry signs the person in', async () => {
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = render();
  const auth = useAuth();
  auth.signIn = 'unavailable';
  signIn.init.mockImplementation(async () => {
    auth.signIn = 'available';
    auth.isAuthenticated = true;
  });
  await wrapper.vm.$nextTick();

  await wrapper.find('[data-test="sign-in-retry"]').trigger('click');
  await flushPromises();
  expect(invalidate).toHaveBeenCalledOnce();
});

it('leaves the queries alone when the retry stays anonymous', async () => {
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = render();
  useAuth().signIn = 'unavailable';
  signIn.init.mockResolvedValue(undefined);
  await wrapper.vm.$nextTick();

  await wrapper.find('[data-test="sign-in-retry"]').trigger('click');
  await flushPromises();
  expect(invalidate).not.toHaveBeenCalled();
});

it('says sign-in is unavailable, without a button, when Keycloak is not configured', async () => {
  const wrapper = render();
  useAuth().signIn = 'unconfigured';
  await wrapper.vm.$nextTick();

  expect(wrapper.find('[data-test="sign-in-not-configured"]').text()).toBe(
    'Sign-in unavailable'
  );
  expect(wrapper.find('button').exists()).toBe(false);
});
