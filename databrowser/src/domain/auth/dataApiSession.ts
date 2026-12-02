// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { watch } from 'vue';
import { dataApiAuth } from '@/config/utils';
import type { BearerSource } from '../api/bearer';
import { signIn } from './keycloak';
import { useAuth } from './store/auth';

// keycloak-js renews a token that expires within this many seconds
const MIN_VALIDITY_SECONDS = 30;

/** Whether requests of the data APIs carry the signed-in person's token. */
export const sendsDataApiBearer = (auth = useAuth()): boolean =>
  dataApiAuth && auth.isAuthenticated;

// A request asked while Keycloak initialises waits to know who asks
const whenReady = async () => {
  const auth = useAuth();
  if (auth.ready) return;
  await new Promise<void>((resolve) => {
    const stop = watch(
      () => auth.ready,
      (ready) => {
        if (!ready) return;
        stop();
        resolve();
      }
    );
  });
};

const currentToken = () => {
  const auth = useAuth();
  return sendsDataApiBearer(auth) ? auth.accessToken : null;
};

/** The signed-in person's Keycloak token, for the data APIs that trust it. */
export const dataApiBearer: BearerSource = {
  token: async () => {
    if (!dataApiAuth) return null;
    await whenReady();
    if (!sendsDataApiBearer()) return null;
    await signIn.renew(MIN_VALIDITY_SECONDS);
    return currentToken();
  },
  renewed: async () => {
    if (!sendsDataApiBearer()) return null;
    await signIn.renew(-1);
    return currentToken();
  },
};
