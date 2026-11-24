// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export type AccessQuery = Record<string, string | string[]>;

export interface AccessLocation {
  pathSegments: string[];
  query: AccessQuery;
}

const trimSlashes = (value: string) => value.replace(/^\/+|\/+$/g, '');

/**
 * Split the `accessURL` of a distribution into the API path, relative to the
 * data service endpoint, and the fixed query of the distribution.
 *
 * The fixed query is what selects the distribution's records, for example
 * `tagfilter=museums`. It is applied to every request.
 */
export const computeAccessLocation = (
  accessURL: string,
  endpointURL?: string
): AccessLocation => {
  const access = new URL(accessURL);
  let path = trimSlashes(access.pathname);

  if (endpointURL != null) {
    const endpoint = new URL(endpointURL);
    if (endpoint.origin !== access.origin) {
      throw new Error(
        `The access URL ${accessURL} is not served by the endpoint ${endpointURL}`
      );
    }
    const prefix = trimSlashes(endpoint.pathname);
    if (prefix !== '') {
      if (path !== prefix && !path.startsWith(`${prefix}/`)) {
        throw new Error(
          `The access URL ${accessURL} is not below the endpoint ${endpointURL}`
        );
      }
      path = trimSlashes(path.slice(prefix.length));
    }
  }

  const pathSegments = path
    .split('/')
    .filter((segment) => segment !== '')
    .map((segment) => decodeURIComponent(segment));

  const query: AccessQuery = {};
  for (const [key, value] of access.searchParams) {
    const present = query[key];
    if (present == null) {
      query[key] = value;
    } else {
      query[key] = [...(Array.isArray(present) ? present : [present]), value];
    }
  }

  return { pathSegments, query };
};
