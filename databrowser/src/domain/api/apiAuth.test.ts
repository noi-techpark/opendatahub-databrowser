// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { InternalAxiosRequestConfig } from 'axios';
import { createPinia, setActivePinia } from 'pinia';
import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../auth/store/auth';
import { buildAuthInterceptor } from './apiAuth';

const state = vi.hoisted(() => ({ dataApiAuth: true }));

vi.mock('@/config/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/utils')>()),
  get dataApiAuth() {
    return state.dataApiAuth;
  },
}));

const request = () => ({ headers: {} }) as InternalAxiosRequestConfig;

describe('buildAuthInterceptor', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    state.dataApiAuth = true;
  });

  it('adds the bearer of a signed-in person to a content request', async () => {
    useAuth().authenticate('token-1');
    const intercept = buildAuthInterceptor(ref('content'));
    const config = await intercept(request());
    expect(config.headers.Authorization).toBe('Bearer token-1');
  });

  it('adds the bearer to a request of the content API named by its domain', async () => {
    useAuth().authenticate('token-1');
    const config = await buildAuthInterceptor(ref('tourism'))(request());
    expect(config.headers.Authorization).toBe('Bearer token-1');
  });

  it('adds no bearer to a request of the timeseries API', async () => {
    useAuth().authenticate('token-1');
    const config = await buildAuthInterceptor(ref('timeseries'))(request());
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('adds no bearer to a request of another domain', async () => {
    useAuth().authenticate('token-1');
    const intercept = buildAuthInterceptor(ref('mobility'));
    const config = await intercept(request());
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('adds no bearer, and does not wait for sign-in, when data API auth is off', async () => {
    state.dataApiAuth = false;
    const intercept = buildAuthInterceptor(ref('content'));
    const config = await intercept(request());
    expect(config.headers.Authorization).toBeUndefined();

    useAuth().authenticate('token-1');
    const signedIn = await intercept(request());
    expect(signedIn.headers.Authorization).toBeUndefined();
  });
});
