// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export const withOdhBaseUrl = (path: string) =>
  `${import.meta.env.VITE_APP_ODH_LOOKUP_BASE_URL}${path}`;

export const DEFAULT_DATE_FORMAT = 'dd.MM.yyyy';
export const DEFAULT_DATE_TIME_FORMAT = 'dd.MM.yyyy HH:mm';

// The catalog API is public and read-only. The default is the production
// catalog, a local catalog is selected with VITE_APP_CATALOG_API_URL
export const DEFAULT_CATALOG_API_URL = 'https://catalog.opendatahub.com/v1';

export const catalogApiUrl = (
  import.meta.env.VITE_APP_CATALOG_API_URL || DEFAULT_CATALOG_API_URL
).replace(/\/+$/, '');

// public-transport-querify is served at /public-transport-querify/ on the catalog's origin; a
// local service is selected with VITE_APP_QUERIFY_URL
export const querifyUrl = (
  import.meta.env.VITE_APP_QUERIFY_URL ||
  `${catalogApiUrl.replace(/\/v\d+$/, '')}/public-transport-querify`
).replace(/\/+$/, '');

// The dataset and distribution pages are the discovery app's, on its own
// origin; a local one is selected with VITE_APP_DISCOVERY_URL
export const DEFAULT_DISCOVERY_URL = 'https://discovery.opendatahub.com';

export const discoveryUrl = (
  import.meta.env.VITE_APP_DISCOVERY_URL || DEFAULT_DISCOVERY_URL
).replace(/\/+$/, '');

export const catalogToolId =
  import.meta.env.VITE_APP_CATALOG_TOOL_ID || 'databrowser';

// The timeseries API, whose origin alone gets the signed-in person's token
// among the timeseries requests; another one is selected with
// VITE_APP_MOBILITY_API_URL, and it must trust the Keycloak the app signs in at
export const DEFAULT_MOBILITY_API_URL = 'https://mobility.api.opendatahub.com';

export const mobilityApiUrl = (
  import.meta.env.VITE_APP_MOBILITY_API_URL || DEFAULT_MOBILITY_API_URL
).replace(/\/+$/, '');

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

// The Open Data Hub site, where the logo of the header leads; another one is
// selected with VITE_APP_WEBSITE_URL
export const DEFAULT_WEBSITE_URL = 'https://opendatahub.com';

export const websiteUrl = (
  import.meta.env.VITE_APP_WEBSITE_URL || DEFAULT_WEBSITE_URL
).replace(/\/+$/, '');

// The address "Send a request" in the header writes to, as in every Open Data
// Hub app; another one is selected with VITE_APP_HELP_EMAIL
export const DEFAULT_HELP_EMAIL = 'help@opendatahub.com';

export const helpEmail =
  import.meta.env.VITE_APP_HELP_EMAIL || DEFAULT_HELP_EMAIL;

export const howToUrl =
  'https://github.com/noi-techpark/odh-docs/wiki/Data-Browser';
