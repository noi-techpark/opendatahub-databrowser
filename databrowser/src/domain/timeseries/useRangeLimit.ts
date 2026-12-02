// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { dataApiAuth } from '@/config/utils';
import { sendsDataApiBearer } from '../auth/dataApiSession';
import { signIn } from '../auth/keycloak';
import { useAuth } from '../auth/store/auth';
import { rangeLimit } from './ranges';

/**
 * The days a range may span for the person on the page, and whether signing
 * in would lift the limit: only where the timeseries API gets their token.
 */
export const useRangeLimit = () => {
  const auth = useAuth();
  const limit = computed(() => rangeLimit(sendsDataApiBearer(auth)));
  return {
    limit,
    offersSignIn: computed(
      () => limit.value != null && dataApiAuth && auth.signIn === 'available'
    ),
    signIn: () => signIn.login(),
  };
};
