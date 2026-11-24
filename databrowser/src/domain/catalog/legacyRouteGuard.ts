// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { NavigationGuard, RouteLocationNormalized } from 'vue-router';
import { computeRouteDomain } from '../datasets/location/routeDomain';
import { computeRoutePath } from '../datasets/location/routePath';
import { computeAccessLocation } from './accessLocation';
import { adapterForDomain } from './adapters';
import { loadDistributionSummaries } from './catalogApi';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from './catalogLocation';
import { findDistributionForRoute, sameQueryValue } from './distributionLookup';
import { distributionIdQueryKey } from './routeKeys';

export interface LegacyRouteNames {
  table: string;
  detail: string;
  // Path routes that stay path routes and carry the distribution in their query
  others: ReadonlySet<string>;
}

type Query = RouteLocationNormalized['query'];

// The fixed query belongs to the distribution, the catalog route does not
// repeat it
const withoutFixedQuery = (
  query: Query,
  accessURL?: string,
  filterKeys: readonly string[] = []
): Query => {
  if (accessURL == null) {
    return query;
  }
  const rest = { ...query };
  for (const [key, value] of Object.entries(
    computeAccessLocation(accessURL).query
  )) {
    if (
      sameQueryValue(
        rest[key],
        value,
        filterKeys.includes(key) && !Array.isArray(value)
      )
    ) {
      delete rest[key];
    }
  }
  return rest;
};

/**
 * Bring a legacy path route (`/dataset/table/tourism/v1/...`) to the catalog
 * distribution it shows, when exactly one matches. It runs before the route
 * renders, so the page never loads twice.
 *
 * - Table and detail routes are redirected to the catalog route of the
 *   distribution, with the rest of the query kept.
 * - The other path routes (edit, raw, new) stay and get the distribution in
 *   their query.
 * - A route without a match, an ambiguous one, or one met while the catalog
 *   cannot be reached stays a path route without catalog context.
 */
export const createLegacyRouteGuard =
  (names: LegacyRouteNames): NavigationGuard =>
  async (to) => {
    const name = String(to.name);
    const isTable = name === names.table;
    const isDetail = name === names.detail;
    if (!isTable && !isDetail && !names.others.has(name)) {
      return true;
    }

    const known = to.query[distributionIdQueryKey];
    const knownId = Array.isArray(known) ? known[0] : known;
    if (knownId != null && knownId !== '') {
      return isTable || isDetail
        ? catalogRedirect(to, knownId, isDetail)
        : true;
    }

    if (adapterForDomain(computeRouteDomain(to)) == null) {
      return true;
    }

    try {
      const match = findDistributionForRoute(
        await loadDistributionSummaries(),
        computeRouteDomain(to),
        computeRoutePath(to),
        to.query
      );
      if (match == null) {
        return true;
      }
      if (isTable || isDetail) {
        return catalogRedirect(to, match.id, isDetail, match.accessURL);
      }
      return {
        name: to.name,
        params: to.params,
        query: { ...to.query, [distributionIdQueryKey]: match.id },
        hash: to.hash,
        replace: true,
      };
    } catch (err) {
      console.warn('Catalog lookup of the route failed', err);
      return true;
    }
  };

const catalogRedirect = (
  to: RouteLocationNormalized,
  distributionId: string,
  isDetail: boolean,
  accessURL?: string
) => {
  const filterKeys = adapterForDomain(
    computeRouteDomain(to)
  )?.combinableParameters;
  const query = { ...withoutFixedQuery(to.query, accessURL, filterKeys) };
  delete query[distributionIdQueryKey];
  const location = isDetail
    ? computeCatalogRecordLocation(distributionId, String(to.params.id), query)
    : computeCatalogTableLocation(distributionId, query);
  return { ...location, hash: to.hash, replace: true };
};
