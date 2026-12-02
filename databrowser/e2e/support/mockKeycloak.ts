// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Page, Route } from '@playwright/test';

// A Keycloak at which a person is signed in or not: the silent check of
// keycloak-js gets a code, exchanged for a token, or login_required. The
// answer goes to the app's own silent-check page, whichever one the build
// names, since keycloak-js reads only an answer from its own origin. The token
// is unsigned: the app reads it, the mocked APIs never check it

const unsignedToken = (claims: object) => {
  const now = Math.floor(Date.now() / 1000);
  const encode = (part: object) =>
    Buffer.from(JSON.stringify(part)).toString('base64url');
  return [
    encode({ alg: 'none', typ: 'JWT' }),
    encode({ sub: 'e2e-person', iat: now, exp: now + 3600, ...claims }),
    'signature',
  ].join('.');
};

export const signedInToken = unsignedToken({
  preferred_username: 'e2e',
  name: 'Test Person',
  typ: 'Bearer',
});

// keycloak-js reads the refresh token as a JWT too
const refreshToken = unsignedToken({ typ: 'Refresh' });

const thirdPartyCookies = (route: Route) =>
  route.fulfill({
    contentType: 'text/html',
    body: "<script>parent.postMessage('unsupported', '*')</script>",
  });

export type KeycloakSession = 'signed-in' | 'signed-out';

const authorize = (
  route: Route,
  appOrigin: string,
  session: KeycloakSession
) => {
  const state = new URL(route.request().url()).searchParams.get('state');
  const answer =
    session === 'signed-in'
      ? 'session_state=e2e&code=e2e-code'
      : 'error=login_required';
  return route.fulfill({
    status: 302,
    headers: {
      location: `${appOrigin}/silent-check-sso.html#state=${state}&${answer}`,
    },
  });
};

const token = (route: Route) =>
  route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      access_token: signedInToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: 3600,
    }),
  });

/** Answers a request of Keycloak's OpenID Connect endpoints; false for another. */
export const answerKeycloak = (
  route: Route,
  page: Page,
  session: KeycloakSession
): Promise<void> | false => {
  const { pathname } = new URL(route.request().url());
  const appOrigin = new URL(page.url()).origin;
  if (pathname.endsWith('/protocol/openid-connect/3p-cookies/step1.html')) {
    return thirdPartyCookies(route);
  }
  if (pathname.endsWith('/protocol/openid-connect/auth')) {
    return authorize(route, appOrigin, session);
  }
  if (pathname.endsWith('/protocol/openid-connect/token')) {
    return token(route);
  }
  return false;
};
