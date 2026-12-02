// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dataApiBearer, sendsDataApiBearer } from './dataApiSession';
import { useAuth } from './store/auth';

const state = vi.hoisted(() => ({ dataApiAuth: true }));
const signIn = vi.hoisted(() => ({ renew: vi.fn() }));

vi.mock('@/config/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/utils')>()),
  get dataApiAuth() {
    return state.dataApiAuth;
  },
}));
vi.mock('./keycloak', () => ({ signIn }));

const tokenOf = (sub: string) => `x.${btoa(JSON.stringify({ sub }))}.x`;

describe('dataApiBearer', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    state.dataApiAuth = true;
    signIn.renew.mockReset();
    signIn.renew.mockResolvedValue(undefined);
  });

  it('gives the token of a signed-in person, renewed first when it is about to expire', async () => {
    useAuth().authenticate(tokenOf('a'));
    signIn.renew.mockImplementation(async () =>
      useAuth().authenticate(tokenOf('b'))
    );
    expect(await dataApiBearer.token()).toBe(tokenOf('b'));
    expect(signIn.renew).toHaveBeenCalledWith(30);
    expect(sendsDataApiBearer()).toBe(true);
  });

  it('gives none to a person who is not signed in', async () => {
    useAuth().ready = true;
    expect(await dataApiBearer.token()).toBeNull();
    expect(signIn.renew).not.toHaveBeenCalled();
    expect(sendsDataApiBearer()).toBe(false);
  });

  it('gives none when the build turns data API auth off', async () => {
    state.dataApiAuth = false;
    useAuth().authenticate(tokenOf('a'));
    expect(await dataApiBearer.token()).toBeNull();
    expect(await dataApiBearer.renewed()).toBeNull();
    expect(sendsDataApiBearer()).toBe(false);
  });

  it('waits for Keycloak to know who is signed in', async () => {
    let token: string | null | undefined;
    void dataApiBearer.token().then((t) => (token = t));
    await flushPromises();
    expect(token).toBeUndefined();
    useAuth().authenticate(tokenOf('a'));
    await flushPromises();
    expect(token).toBe(tokenOf('a'));
  });

  it('forces a renewal after a refusal', async () => {
    useAuth().authenticate(tokenOf('a'));
    signIn.renew.mockImplementation(async () =>
      useAuth().authenticate(tokenOf('b'))
    );
    expect(await dataApiBearer.renewed()).toBe(tokenOf('b'));
    expect(signIn.renew).toHaveBeenCalledWith(-1);
  });

  it('gives none when the renewal signed the person out', async () => {
    useAuth().authenticate(tokenOf('a'));
    signIn.renew.mockImplementation(async () => useAuth().unauthenticate());
    expect(await dataApiBearer.renewed()).toBeNull();
  });
});
