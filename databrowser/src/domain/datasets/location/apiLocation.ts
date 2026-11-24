// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { stringifyQuery } from 'vue-router';
import {
  DatasetDomain,
  DatasetId,
  DatasetPath,
  DatasetQuery,
} from '../config/types';
import { stringifyRouteQuery } from './stringifyQuery';
import { adapterForDomain, parseBbox } from '../../catalog/adapters';
import { FixedQueryConflict, mergeFixedQuery } from '../../catalog/fixedQuery';
import { bboxQueryKey, distributionIdQueryKey } from '../../catalog/routeKeys';
import {
  domainIsKnownToHaveOpenApiDocument,
  domainWithOpenApiDocument,
} from '../../openApi';

export const computeApiBaseUrl = (domain: DatasetDomain) => {
  if (domainIsKnownToHaveOpenApiDocument(domain)) {
    return domainWithOpenApiDocument[domain].baseUrl;
  }
  console.error('Unknown domain, can not compute base URL', domain);
};

export const computeApiPath = (path: DatasetPath) => path.join('/');

type ApiQuery = DatasetQuery['raw'];

/**
 * The query sent to the API: the route query without the parameters that only
 * belong to the databrowser, plus the fixed query of the distribution. The
 * area of a table request is turned into the area filter of the API family.
 */
export const computeApiQuery = (
  domain: DatasetDomain,
  query: DatasetQuery | undefined,
  id: DatasetId | undefined
): ApiQuery => {
  const raw = query?.raw ?? {};
  const ownQuery = Object.fromEntries(
    Object.entries(raw).filter(
      ([key]) => key !== distributionIdQueryKey && key !== bboxQueryKey
    )
  );
  const adapter = adapterForDomain(domain);
  // A single record is read by id, the filter that selects the distribution's
  // records does not apply
  const apiQuery =
    id == null
      ? mergeFixedQuery(ownQuery, query?.fixed, adapter?.combinableParameters)
          .query
      : ownQuery;

  const bbox = parseBbox(raw[bboxQueryKey]);
  if (id != null || bbox == null || adapter == null) {
    return apiQuery;
  }

  return adapter.applyArea(stringifyRouteQuery(apiQuery), bbox);
};

/**
 * The user's parameters that the distribution's fixed query overrides because
 * the API cannot combine them.
 */
export const computeFixedQueryConflicts = (
  domain: DatasetDomain,
  query: DatasetQuery | undefined
): FixedQueryConflict[] =>
  mergeFixedQuery(
    query?.raw ?? {},
    query?.fixed,
    adapterForDomain(domain)?.combinableParameters
  ).conflicts;

export const computeApiFullUrl = (
  domain: DatasetDomain,
  path: DatasetPath,
  id: DatasetId | undefined,
  query: DatasetQuery | undefined
) => {
  if (domain === 'tourism') {
    return computeApiFullUrlForTourismDomain(domain, path, id, query);
  }

  if (domain === 'mobility') {
    return computeApiFullUrlForMobilityDomain(domain, path, id, query);
  }

  return computeApiFullUrlForFallbackDomain(domain, path, id, query);
};

export const computeApiPushResponseUrl = (domain: DatasetDomain) => {
  if (domain === 'tourism') {
    return computePushResponseApiFullUrlForTourismDomain(domain);
  }

  // For other domains, use the fallback handling
  return undefined;
};

const computePushResponseApiFullUrlForTourismDomain = (
  domain: DatasetDomain
) => {
  const baseUrl = computeApiBaseUrl(domain);
  return `${baseUrl}/v1/PushResponseSearch`;
};

const computeApiFullUrlForTourismDomain = (
  domain: DatasetDomain,
  path: DatasetPath,
  id: DatasetId | undefined,
  query: DatasetQuery | undefined
) => {
  const baseUrl = computeApiBaseUrl(domain);
  const pathString = computeApiPath(path);
  const idString = id == null ? '' : `/${id}`;
  const queryString =
    query == null
      ? ''
      : `?${stringifyQuery(computeApiQuery(domain, query, id))}`;
  return `${baseUrl}/${pathString}${idString}${queryString}`;
};

// Fallback uses the same handling as for tourism domain
const computeApiFullUrlForFallbackDomain = (
  domain: DatasetDomain,
  path: DatasetPath,
  id: DatasetId | undefined,
  query: DatasetQuery | undefined
) => computeApiFullUrlForTourismDomain(domain, path, id, query);

const computeApiFullUrlForMobilityDomain = (
  domain: DatasetDomain,
  path: DatasetPath,
  id: DatasetId | undefined,
  query: DatasetQuery | undefined
) => {
  const baseUrl = computeApiBaseUrl(domain);

  const idProperty =
    path.at(1) === 'flat'
      ? // Station type mobility uses the scode property as id
        'scode'
      : path.at(1) === 'flat,event'
        ? // Event origin mobility uses the evuuid property as id
          'evuuid'
        : // Unknown mobility type, no id property
          null;

  // The URL for event origin details nodes uses all path params except the last one
  // All other mobility nodes use all path params
  const pathString =
    idProperty === 'evuuid' && id != null
      ? computeApiPath(path.slice(0, -1))
      : computeApiPath(path);

  const enhancedQuery = computeApiQuery(domain, query, id);

  if (id != null && idProperty != null) {
    // Add the id to the query
    enhancedQuery['where'] = `and(${idProperty}.eq."${id}")`;
  }

  const queryString = `?${stringifyQuery(enhancedQuery)}`;
  const latest = id != null ? '/*/latest' : '';
  return `${baseUrl}/${pathString}${latest}${queryString}`;
};
