// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RouteLocationNormalized } from 'vue-router';
import { computeRouteCatalogDatasetId } from '../../catalog/routeCatalogDataset';
import { computeRoutePath } from './routePath';

/**
 * The key the view settings of a dataset route are saved under: the catalog
 * dataset, or the path of a legacy route no dataset matches.
 */
export const computeRouteViewSettingsKey = (
  route: Pick<RouteLocationNormalized, 'name' | 'params' | 'query'>
): string => {
  return (
    computeRouteCatalogDatasetId(route) ??
    computeRoutePath(route as RouteLocationNormalized).join('/')
  );
};
