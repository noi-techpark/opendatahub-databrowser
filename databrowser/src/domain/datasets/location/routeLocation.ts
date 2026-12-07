// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { reactiveComputed } from '@vueuse/core';
import { MaybeRef, MaybeRefOrGetter, ToRefs, toRefs, toValue } from 'vue';
import { RouteLocationNormalizedLoaded } from 'vue-router';
import { CatalogDatasetTarget } from '../../catalog/catalogDatasetRoute';
import { catalogDatasetIdQueryKey } from '../../catalog/routeKeys';
import { CatalogPage, isCatalogRouteName } from '../../catalog/routeNames';
import { RouteLocation } from '../config/types';
import { DatasetPage } from '../../../routes';
import { computeRouteDomain } from './routeDomain';
import { computeRouteId } from './routeId';
import { computeRouteName } from './routeName';
import { computeRecordPathSegments } from './recordPath';
import { computeRoutePath } from './routePath';
import { computeRouteQuery } from './routeQuery';

/**
 * A catalog route holds the dataset id and the API query state, and the
 * API path and fixed query come from the dataset. It is described as the
 * table or detail route of the same view.
 */
const computeCatalogRouteLocation = (
  route: RouteLocationNormalizedLoaded,
  target: CatalogDatasetTarget | undefined
): RouteLocation => {
  const isRecord = route.name === CatalogPage.RECORD;
  return {
    routeName: isRecord ? DatasetPage.DETAIL : DatasetPage.TABLE,
    routeDomain: target?.domain,
    routePath:
      target == null
        ? []
        : isRecord
          ? computeRecordPathSegments(target.domain, target.pathSegments)
          : target.pathSegments,
    routeQuery: {
      ...route.query,
      [catalogDatasetIdQueryKey]: String(route.params.catalogDatasetId),
    },
    routeId: isRecord ? String(route.params.recordId) : undefined,
    routeFixedQuery: target?.query,
  };
};

export const computeRouteLocation = (
  route: RouteLocationNormalizedLoaded,
  target?: CatalogDatasetTarget
): RouteLocation =>
  isCatalogRouteName(route.name)
    ? computeCatalogRouteLocation(route, target)
    : {
        routeName: computeRouteName(route),
        routeDomain: computeRouteDomain(route),
        routePath: computeRoutePath(route),
        routeQuery: computeRouteQuery(route),
        routeId: computeRouteId(route),
        // Always present, so that the refs cover a later catalog route
        routeFixedQuery: undefined,
      };

export const useComputeRouteLocation = (
  route: MaybeRef<RouteLocationNormalizedLoaded>,
  target?: MaybeRefOrGetter<CatalogDatasetTarget | undefined>
): ToRefs<RouteLocation> => {
  const result = reactiveComputed(() =>
    computeRouteLocation(toValue(route), toValue(target))
  );

  return toRefs(result);
};
