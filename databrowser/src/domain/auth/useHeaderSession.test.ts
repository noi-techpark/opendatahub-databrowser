// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import { useAuth } from './store/auth';
import { useHeaderSession } from './useHeaderSession';

const signIn = vi.hoisted(() => ({
  init: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  accountUrl: () => 'https://kc/account',
}));

vi.mock('./keycloak', () => ({ signIn }));

enableAutoUnmount(afterEach);

const queryClient = new QueryClient();

const session = () => {
  setActivePinia(createPinia());
  let result!: ReturnType<typeof useHeaderSession>;
  mount(
    defineComponent({
      setup() {
        result = useHeaderSession();
        return () => null;
      },
    }),
    {
      global: {
        plugins: [
          createI18n({ legacy: false, locale: 'en', messages: { en } }),
          [VueQueryPlugin, { queryClient }],
        ],
      },
    }
  );
  return result;
};

const token = (name: string) =>
  `${btoa('{"alg":"none"}')}.${btoa(JSON.stringify({ name }))}.`;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  signIn.init.mockReset();
});

it('offers Log in and Register while Keycloak initialises', () => {
  const s = session();
  expect(s.signInLink.value).toEqual({ label: 'Log in' });
  expect(s.registerLink.value).toEqual({ label: 'Register' });
  expect(s.user.value).toBeUndefined();

  s.signIn();
  s.register();
  expect(signIn.login).toHaveBeenCalledOnce();
  expect(signIn.register).toHaveBeenCalledOnce();
});

it('names a signed-in person with the initials of the first and last name', () => {
  const s = session();
  useAuth().authenticate(token('Ada King Lovelace'));
  expect(s.user.value).toEqual({ name: 'Ada King Lovelace', initials: 'AL' });
  expect(s.signedIn.value).toBe(true);
  expect(s.accountHref()).toBe('https://kc/account');

  s.signOut();
  expect(signIn.logout).toHaveBeenCalledOnce();
});

it('turns Log in into a retry and drops Register when Keycloak was unreachable', async () => {
  const s = session();
  useAuth().signIn = 'unavailable';
  expect(s.signInLink.value).toEqual({
    label: 'Sign-in unavailable, try again',
  });
  expect(s.registerLink.value).toBeUndefined();

  await s.signIn();
  expect(signIn.init).toHaveBeenCalledOnce();
  expect(signIn.login).not.toHaveBeenCalled();
});

it('refetches the queries when the retry signs the person in', async () => {
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const s = session();
  const auth = useAuth();
  auth.signIn = 'unavailable';
  signIn.init.mockImplementation(async () => {
    auth.signIn = 'available';
    auth.isAuthenticated = true;
  });

  await s.signIn();
  expect(invalidate).toHaveBeenCalledOnce();
});

it('leaves the queries alone when the retry stays anonymous', async () => {
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const s = session();
  useAuth().signIn = 'unavailable';
  signIn.init.mockResolvedValue(undefined);

  await s.signIn();
  expect(invalidate).not.toHaveBeenCalled();
});

it('offers no sign-in when Keycloak is not configured', () => {
  const s = session();
  useAuth().signIn = 'unconfigured';
  expect(s.unconfigured.value).toBe(true);
  expect(s.signInLink.value).toBeUndefined();
  expect(s.registerLink.value).toBeUndefined();
});
