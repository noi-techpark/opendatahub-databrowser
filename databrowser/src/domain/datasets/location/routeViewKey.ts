// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RouteLocationNormalized } from 'vue-router';
import { computeRouteDistributionId } from '../../catalog/routeDistribution';
import { computeRoutePath } from './routePath';

/**
 * The key the view settings of a dataset route are saved under: the catalog
 * distribution, or the path of a legacy route no distribution matches.
 */
export const computeRouteViewSettingsKey = (
  route: Pick<RouteLocationNormalized, 'name' | 'params' | 'query'>
): string => {
  return (
    computeRouteDistributionId(route) ??
    computeRoutePath(route as RouteLocationNormalized).join('/')
  );
};
