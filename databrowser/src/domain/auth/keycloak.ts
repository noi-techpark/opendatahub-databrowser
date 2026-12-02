// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import Keycloak from 'keycloak-js';
import { useAuth } from './store/auth';

export const initTimeoutMs = 5000;
const refreshIntervalMs = 6000;

// Keycloak is optional: without its three variables the app runs anonymously
export const keycloakFromEnv = (): Keycloak | null => {
  const url = import.meta.env.VITE_APP_KEYCLOAK_URL;
  const realm = import.meta.env.VITE_APP_KEYCLOAK_REALM;
  const clientId = import.meta.env.VITE_APP_KEYCLOAK_CLIENT_ID;
  return url && realm && clientId
    ? new Keycloak({ url, realm, clientId })
    : null;
};

// keycloak-js removes the answer of a sign-in from the address while it
// initialises; one that never got that far (Keycloak unreachable, init timed
// out) would otherwise stay in the address and in every link copied from it
const dropCallbackFragment = () => {
  const answer = new URLSearchParams(window.location.hash.slice(1));
  if (!answer.has('state') || !(answer.has('code') || answer.has('error'))) {
    return;
  }
  window.history.replaceState(
    window.history.state,
    '',
    window.location.pathname + window.location.search
  );
};

export interface SignInOptions {
  timeoutMs?: number;
  silentCheckSsoRedirectUri?: string;
}

// A Keycloak instance initialises only once, so every attempt gets a new one
export const createSignIn = (
  create: () => Keycloak | null,
  {
    timeoutMs = initTimeoutMs,
    silentCheckSsoRedirectUri = import.meta.env.VITE_APP_KEYCLOAK_REDIRECT_URI,
  }: SignInOptions = {}
) => {
  let current: Keycloak | null = null;
  let attempt: Promise<void> | null = null;
  let refresh: ReturnType<typeof setInterval> | undefined;

  const wire = (kc: Keycloak) => {
    const auth = useAuth();
    const authenticate = () => current === kc && auth.authenticate(kc.token);
    const unauthenticate = () => current === kc && auth.unauthenticate();
    kc.onAuthSuccess = authenticate;
    kc.onAuthRefreshSuccess = authenticate;
    kc.onAuthError = unauthenticate;
    kc.onAuthRefreshError = unauthenticate;
  };

  const startRefresh = (kc: Keycloak) => {
    clearInterval(refresh);
    refresh = setInterval(() => {
      kc.updateToken(70).catch(() => {
        if (kc.token) {
          kc.clearToken();
        }
      });
    }, refreshIntervalMs);
  };

  // Without a silent check page, check-sso would redirect the whole window
  // to Keycloak on load. With one, keycloak-js would still fall back to that
  // redirect once Keycloak's 3rd-party iframe reports blocked cookies, which
  // reloads the page the person arrived on: the fallback stays off, and a
  // browser that blocks the cookies leaves the person signed out until Sign in
  const initOptions = {
    ...(silentCheckSsoRedirectUri
      ? {
          onLoad: 'check-sso' as const,
          silentCheckSsoRedirectUri,
          silentCheckSsoFallback: false,
        }
      : {}),
    pkceMethod: 'S256' as const,
    messageReceiveTimeout: Math.min(5000, timeoutMs),
  };

  const withTimeout = <T>(promise: Promise<T>) =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Keycloak init timed out')),
        timeoutMs
      );
      promise.then(resolve, reject).finally(() => clearTimeout(timer));
    });

  const init = (): Promise<void> => {
    if (attempt != null) {
      return attempt;
    }

    const auth = useAuth();
    let kc: Keycloak | null = null;
    try {
      kc = create();
    } catch {
      kc = null;
    }
    current = kc;
    clearInterval(refresh);

    if (kc == null) {
      auth.signIn = 'unconfigured';
      auth.ready = true;
      return Promise.resolve();
    }

    auth.signIn = 'initialising';
    wire(kc);
    const instance = kc;
    attempt = withTimeout(instance.init(initOptions))
      .then(() => {
        if (current !== instance) {
          return;
        }
        auth.signIn = 'available';
        startRefresh(instance);
      })
      .catch(() => {
        if (current !== instance) {
          return;
        }
        current = null;
        attempt = null;
        auth.signIn = 'unavailable';
      })
      .finally(() => {
        dropCallbackFragment();
        auth.ready = true;
      });
    return attempt;
  };

  const whenAvailable = async (action: (kc: Keycloak) => unknown) => {
    await init();
    if (current != null && useAuth().signIn === 'available') {
      await action(current);
    }
  };

  // A failed renewal is not thrown: onAuthRefreshError has signed the person
  // out of the store, which the caller reads next
  const renew = async (minValiditySeconds: number) => {
    const kc = current;
    if (kc == null || useAuth().signIn !== 'available') return;
    await kc.updateToken(minValiditySeconds).catch(() => false);
  };

  return {
    init,
    renew,
    login: () => whenAvailable((kc) => kc.login()),
    register: () => whenAvailable((kc) => kc.register()),
    logout: () => whenAvailable((kc) => kc.logout()),
    accountUrl: () => {
      try {
        return current?.createAccountUrl() ?? '';
      } catch {
        return '';
      }
    },
  };
};

export const signIn = createSignIn(keycloakFromEnv);
