// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import Keycloak from 'keycloak-js';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSignIn, keycloakFromEnv } from './keycloak';
import { useAuth } from './store/auth';

const fakeKeycloak = (init: () => Promise<boolean>) =>
  ({
    init: vi.fn(init),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateToken: vi.fn(() => Promise.resolve(true)),
    clearToken: vi.fn(),
    createAccountUrl: () => 'https://kc/account',
    token: undefined,
  }) as unknown as Keycloak & {
    init: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
  };

const never = () => new Promise<boolean>(() => {});

describe('createSignIn', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is anonymous and ready without a Keycloak configuration', async () => {
    const signIn = createSignIn(() => null);
    await expect(signIn.init()).resolves.toBeUndefined();

    const auth = useAuth();
    expect(auth.signIn).toBe('unconfigured');
    expect(auth.ready).toBe(true);
    expect(auth.isAuthenticated).toBe(false);
    expect(signIn.accountUrl()).toBe('');
  });

  it('stays anonymous, ready and without a redirect when init fails', async () => {
    const kc = fakeKeycloak(() => Promise.reject(new Error('3rd party')));
    const signIn = createSignIn(() => kc);
    await expect(signIn.init()).resolves.toBeUndefined();

    const auth = useAuth();
    expect(auth.signIn).toBe('unavailable');
    expect(auth.ready).toBe(true);
    expect(auth.isAuthenticated).toBe(false);
    expect(kc.login).not.toHaveBeenCalled();
    await signIn.login();
    expect(kc.login).not.toHaveBeenCalled();
  });

  it('gives up on an init that never answers after the timeout', async () => {
    const kc = fakeKeycloak(never);
    const signIn = createSignIn(() => kc, { timeoutMs: 5000 });
    const done = signIn.init();

    expect(useAuth().ready).toBe(false);
    await vi.advanceTimersByTimeAsync(4999);
    expect(useAuth().ready).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await done;

    expect(useAuth().ready).toBe(true);
    expect(useAuth().signIn).toBe('unavailable');
  });

  it('ignores a sign-in that arrives after the timeout', async () => {
    const kc = fakeKeycloak(never);
    const signIn = createSignIn(() => kc, { timeoutMs: 100 });
    const done = signIn.init();
    await vi.advanceTimersByTimeAsync(100);
    await done;

    kc.token = 'late';
    kc.onAuthSuccess?.();
    expect(useAuth().isAuthenticated).toBe(false);
  });

  it('never redirects to Keycloak on load', async () => {
    const kc = fakeKeycloak(() => Promise.resolve(false));
    await createSignIn(() => kc, { silentCheckSsoRedirectUri: '' }).init();
    expect(kc.init).toHaveBeenCalledWith(
      expect.not.objectContaining({ onLoad: expect.anything() })
    );

    const silent = fakeKeycloak(() => Promise.resolve(false));
    await createSignIn(() => silent, {
      silentCheckSsoRedirectUri: 'https://app/silent.html',
    }).init();
    expect(silent.init).toHaveBeenCalledWith(
      expect.objectContaining({ onLoad: 'check-sso' })
    );
  });

  it('drops a sign-in answer from the address when init fails before reading it', async () => {
    window.history.replaceState(null, '', '/x?a=1#state=s&code=c');
    const kc = fakeKeycloak(() => Promise.reject(new Error('down')));
    await createSignIn(() => kc).init();

    expect(window.location.pathname + window.location.search).toBe('/x?a=1');
    expect(window.location.hash).toBe('');
  });

  it('keeps a fragment that is not a sign-in answer', async () => {
    window.history.replaceState(null, '', '/x#section');
    const kc = fakeKeycloak(() => Promise.resolve(false));
    await createSignIn(() => kc).init();

    expect(window.location.hash).toBe('#section');
  });

  it('retries with a new instance, and signs in when it is back', async () => {
    const down = fakeKeycloak(() => Promise.reject(new Error('down')));
    const up = fakeKeycloak(() => Promise.resolve(true));
    const instances = [down, up];
    const signIn = createSignIn(() => instances.shift() ?? null);

    await signIn.init();
    expect(useAuth().signIn).toBe('unavailable');

    await signIn.init();
    expect(useAuth().signIn).toBe('available');
    await signIn.login();
    expect(up.login).toHaveBeenCalledOnce();
    expect(down.login).not.toHaveBeenCalled();
  });

  it('shares one attempt between concurrent callers', async () => {
    const kc = fakeKeycloak(() => Promise.resolve(false));
    const create = vi.fn(() => kc);
    const signIn = createSignIn(create);

    await Promise.all([signIn.init(), signIn.init(), signIn.login()]);
    expect(create).toHaveBeenCalledOnce();
    expect(kc.login).toHaveBeenCalledOnce();
  });

  it('authenticates the store from the Keycloak callbacks', async () => {
    const kc = fakeKeycloak(() => Promise.resolve(true));
    await createSignIn(() => kc).init();

    kc.token = 'a.b.c';
    kc.onAuthSuccess?.();
    expect(useAuth().isAuthenticated).toBe(true);
    kc.onAuthRefreshError?.();
    expect(useAuth().isAuthenticated).toBe(false);
  });

  it('renews the token through Keycloak once it is available', async () => {
    const kc = fakeKeycloak(() => Promise.resolve(true));
    const signIn = createSignIn(() => kc);
    await signIn.renew(30);
    expect(kc.updateToken).not.toHaveBeenCalled();

    await signIn.init();
    await signIn.renew(30);
    expect(kc.updateToken).toHaveBeenCalledWith(30);
  });

  it('leaves a failed renewal to the store instead of throwing', async () => {
    const kc = fakeKeycloak(() => Promise.resolve(true));
    vi.mocked(kc.updateToken).mockRejectedValueOnce(new Error('refused'));
    const signIn = createSignIn(() => kc);
    await signIn.init();
    await expect(signIn.renew(-1)).resolves.toBeUndefined();
  });
});

describe('createSignIn with keycloak-js', () => {
  const realKeycloak = () =>
    new Keycloak({ url: 'https://kc.example', realm: 'odh', clientId: 'app' });

  const answerThirdPartyCheck = async (data: string) => {
    await vi.waitFor(() =>
      expect(document.querySelector('iframe')).not.toBeNull()
    );
    const iframe = document.querySelector('iframe') as HTMLIFrameElement;
    window.dispatchEvent(
      new MessageEvent('message', { data, source: iframe.contentWindow })
    );
  };

  let assign: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useRealTimers();
    document.body.innerHTML = '';
    assign = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      href: 'https://app.example/',
      pathname: '/',
      search: '',
      hash: '',
      assign,
    } as unknown as Location);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stays on the page and signed out when 3rd-party cookies are blocked', async () => {
    const signIn = createSignIn(realKeycloak, {
      silentCheckSsoRedirectUri: 'https://app/silent.html',
      timeoutMs: 1000,
    });
    const done = signIn.init();
    await answerThirdPartyCheck('unsupported');
    await done;

    expect(assign).not.toHaveBeenCalled();
    expect(useAuth().isAuthenticated).toBe(false);
    expect(useAuth().ready).toBe(true);
  });

  it('keeps the silent-check fallback off', async () => {
    const kc = fakeKeycloak(() => Promise.resolve(false));
    await createSignIn(() => kc, {
      silentCheckSsoRedirectUri: 'https://app/silent.html',
    }).init();
    expect(kc.init).toHaveBeenCalledWith(
      expect.objectContaining({
        onLoad: 'check-sso',
        silentCheckSsoFallback: false,
      })
    );
  });

  it('never leaves the callback fragment in the address', async () => {
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      href: 'https://app.example/catalog/distributions/x#state=s&code=c',
      pathname: '/catalog/distributions/x',
      search: '',
      hash: '#state=s&code=c',
      assign,
    } as unknown as Location);
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const signIn = createSignIn(realKeycloak, {
      silentCheckSsoRedirectUri: 'https://app/silent.html',
      timeoutMs: 300,
    });
    const done = signIn.init();
    await answerThirdPartyCheck('supported');
    await done;

    expect(replaceState.mock.calls[0][2]).toBe(
      'https://app.example/catalog/distributions/x'
    );
  });

  it('does not redirect when Keycloak answers that cookies are supported', async () => {
    const signIn = createSignIn(realKeycloak, {
      silentCheckSsoRedirectUri: 'https://app/silent.html',
      timeoutMs: 300,
    });
    const done = signIn.init();
    await answerThirdPartyCheck('supported');
    await done;

    expect(assign).not.toHaveBeenCalled();
  });

  it('does not redirect when Keycloak never answers', async () => {
    const signIn = createSignIn(realKeycloak, {
      silentCheckSsoRedirectUri: 'https://app/silent.html',
      timeoutMs: 200,
    });
    await signIn.init();

    expect(assign).not.toHaveBeenCalled();
    expect(useAuth().signIn).toBe('unavailable');
  });
});

describe('keycloakFromEnv', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is null unless the url, the realm and the client are all set', () => {
    vi.stubEnv('VITE_APP_KEYCLOAK_URL', '');
    vi.stubEnv('VITE_APP_KEYCLOAK_REALM', 'odh');
    vi.stubEnv('VITE_APP_KEYCLOAK_CLIENT_ID', 'databrowser');
    expect(keycloakFromEnv()).toBeNull();

    vi.stubEnv('VITE_APP_KEYCLOAK_URL', 'https://kc.example');
    expect(keycloakFromEnv()).not.toBeNull();
  });
});
