// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { NavigationGuard, RouteLocationNormalized } from 'vue-router';
import { computeRouteDomain } from '../datasets/location/routeDomain';
import { computeRoutePath } from '../datasets/location/routePath';
import { adapterForDomain } from './adapters';
import { loadCatalogDatasetSummaries } from './catalogApi';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from './catalogLocation';
import {
  findCatalogDatasetForRoute,
  withoutFixedQuery,
} from './catalogDatasetLookup';
import { catalogDatasetIdQueryKey } from './routeKeys';

export interface LegacyRouteNames {
  table: string;
  detail: string;
  // Path routes that stay path routes and carry the dataset in their query
  others: ReadonlySet<string>;
}

/**
 * Bring a legacy path route (`/dataset/table/tourism/v1/...`) to the catalog
 * dataset it shows, when exactly one matches. It runs before the route
 * renders, so the page never loads twice.
 *
 * - Table and detail routes are redirected to the catalog route of the
 *   dataset, with the rest of the query kept.
 * - The other path routes (edit, raw, new) stay and get the dataset in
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

    const known = to.query[catalogDatasetIdQueryKey];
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
      const match = findCatalogDatasetForRoute(
        await loadCatalogDatasetSummaries(),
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
        query: { ...to.query, [catalogDatasetIdQueryKey]: match.id },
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
  catalogDatasetId: string,
  isDetail: boolean,
  accessURL?: string
) => {
  const filterKeys = adapterForDomain(
    computeRouteDomain(to)
  )?.combinableParameters;
  const query = { ...withoutFixedQuery(to.query, accessURL, filterKeys) };
  delete query[catalogDatasetIdQueryKey];
  const location = isDetail
    ? computeCatalogRecordLocation(
        catalogDatasetId,
        String(to.params.id),
        query
      )
    : computeCatalogTableLocation(catalogDatasetId, query);
  return { ...location, hash: to.hash, replace: true };
};
