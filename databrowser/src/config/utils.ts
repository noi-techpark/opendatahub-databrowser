// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Every origin of another service is the build's own environment's, so a
// testing build never falls back to production. vite.config.env.ts refuses a
// build without them; this guards the dev server and anything else that
// skips the build
const environmentUrl = (name: string, value: string | undefined): string => {
  const given = value?.trim().replace(/\/+$/, '');
  if (!given) throw new Error(`${name} is not set`);
  return given;
};

export const withOdhBaseUrl = (path: string) =>
  `${import.meta.env.VITE_APP_ODH_LOOKUP_BASE_URL}${path}`;

export const DEFAULT_DATE_FORMAT = 'dd.MM.yyyy';
export const DEFAULT_DATE_TIME_FORMAT = 'dd.MM.yyyy HH:mm';

// The catalog API, public and read-only
export const catalogApiUrl = environmentUrl(
  'VITE_APP_CATALOG_API_URL',
  import.meta.env.VITE_APP_CATALOG_API_URL
);

// public-transport-querify is served at /public-transport-querify/ on the catalog's origin; a
// local service is selected with VITE_APP_QUERIFY_URL
export const querifyUrl = (
  import.meta.env.VITE_APP_QUERIFY_URL ||
  `${catalogApiUrl.replace(/\/v\d+$/, '')}/public-transport-querify`
).replace(/\/+$/, '');

// The collection and dataset pages are the discovery app's, on its own origin
export const discoveryUrl = environmentUrl(
  'VITE_APP_DISCOVERY_URL',
  import.meta.env.VITE_APP_DISCOVERY_URL
);

export const catalogToolId =
  import.meta.env.VITE_APP_CATALOG_TOOL_ID || 'databrowser';

// The timeseries API, whose origin alone gets the signed-in person's token
// among the timeseries requests; it must trust the Keycloak the app signs in at
export const mobilityApiUrl = environmentUrl(
  'VITE_APP_MOBILITY_API_URL',
  import.meta.env.VITE_APP_MOBILITY_API_URL
);

// The data APIs are called with the signed-in person's token unless this is
// "false". A local build signs in at a local Keycloak that the public data
// APIs do not know, and would send them a token they answer with 401
export const dataApiAuth = import.meta.env.VITE_APP_DATA_API_AUTH !== 'false';

// Origin of the Open Data Hub console, where a view is pinned to the
// dashboard. Empty leaves out the pin button
export const consoleUrl = (import.meta.env.VITE_APP_CONSOLE_URL || '').replace(
  /\/+$/,
  ''
);

// The guided "What's new" tour, a build switch: on for the testing and local
// builds whose test data its steps name, off for production
export const tourEnabled = import.meta.env.VITE_APP_TOUR === 'true';

// The Open Data Hub site, where the logo of the header leads
export const websiteUrl = environmentUrl(
  'VITE_APP_WEBSITE_URL',
  import.meta.env.VITE_APP_WEBSITE_URL
);

// The address "Send a request" in the header writes to, as in every Open Data
// Hub app; another one is selected with VITE_APP_HELP_EMAIL
export const DEFAULT_HELP_EMAIL = 'help@opendatahub.com';

export const helpEmail =
  import.meta.env.VITE_APP_HELP_EMAIL || DEFAULT_HELP_EMAIL;

export const howToUrl =
  'https://github.com/noi-techpark/odh-docs/wiki/Data-Browser';
