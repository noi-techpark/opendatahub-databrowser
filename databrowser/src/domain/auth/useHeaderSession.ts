// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQueryClient } from '@tanstack/vue-query';
import {
  initialsOf,
  type HeaderUser,
  type SiteShellLink,
} from 'opendatahub-vue-design';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { signIn } from './keycloak';
import { useAuth } from './store/auth';

/**
 * The sign-in part of the site header: the signed-in person, or Log in and
 * Register. An unreachable Keycloak turns Log in into a retry and drops
 * Register; an unconfigured one offers neither.
 */
export function useHeaderSession() {
  const { t } = useI18n();
  const auth = useAuth();
  const queryClient = useQueryClient();

  const user = computed<HeaderUser | undefined>(() => {
    if (!auth.isAuthenticated) return undefined;
    const name = auth.user?.name ?? '';
    return { name, initials: initialsOf(name) };
  });

  const signInLink = computed<SiteShellLink | undefined>(() => {
    if (auth.signIn === 'unconfigured') return undefined;
    if (auth.signIn === 'unavailable') return { label: t('auth.signInRetry') };
    return { label: t('auth.logIn') };
  });

  const registerLink = computed<SiteShellLink | undefined>(() =>
    auth.signIn === 'unavailable' || auth.signIn === 'unconfigured'
      ? undefined
      : { label: t('auth.register') }
  );

  async function retry() {
    await signIn.init();
    if (auth.isAuthenticated) {
      queryClient.invalidateQueries();
    }
  }

  return {
    user,
    signedIn: computed(() => auth.isAuthenticated),
    unconfigured: computed(() => auth.signIn === 'unconfigured'),
    accountHref: () => signIn.accountUrl(),
    signInLink,
    registerLink,
    signIn: () => (auth.signIn === 'unavailable' ? retry() : signIn.login()),
    register: () => signIn.register(),
    signOut: () => signIn.logout(),
  };
}
