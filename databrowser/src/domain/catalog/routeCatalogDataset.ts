// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RouteLocationNormalized } from 'vue-router';
import { catalogDatasetIdQueryKey } from './routeKeys';
import { isCatalogRouteName } from './routeNames';

const firstString = (
  value: string | null | (string | null)[] | undefined
): string | undefined => {
  const first = Array.isArray(value) ? value[0] : value;
  return first == null || first === '' ? undefined : first;
};

/**
 * The catalog dataset a dataset route shows: the `catalogDatasetId`
 * parameter of a catalog route, or the query parameter of a path route (edit,
 * raw, new) that was reached from one. A path route without it is a legacy
 * route no dataset matched.
 */
export const computeRouteCatalogDatasetId = (
  route: Pick<RouteLocationNormalized, 'name' | 'params' | 'query'>
): string | undefined =>
  isCatalogRouteName(route.name)
    ? firstString(route.params.catalogDatasetId)
    : firstString(route.query[catalogDatasetIdQueryKey]);
