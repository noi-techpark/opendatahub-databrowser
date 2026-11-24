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

export const catalogToolId =
  import.meta.env.VITE_APP_CATALOG_TOOL_ID || 'databrowser';
