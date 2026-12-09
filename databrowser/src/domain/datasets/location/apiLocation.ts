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
import { appQueryKeys } from '../../address/appKeys';
import { stringifyQueryValue, stringifyRouteQuery } from './stringifyQuery';
import { adapterForDomain, parseBbox } from '../../catalog/adapters';
import { mergeFixedQuery } from '../../catalog/fixedQuery';
import {
  bboxQueryKey,
  catalogDatasetIdQueryKey,
  searchQueryKey,
} from '../../catalog/routeKeys';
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
 * belong to the databrowser, plus the fixed query of the dataset. The search
 * and the area of a table request are turned into the search and the area
 * filter of the API family.
 */
export const computeApiQuery = (
  domain: DatasetDomain,
  query: DatasetQuery | undefined,
  id: DatasetId | undefined
): ApiQuery => {
  const raw = query?.raw ?? {};
  const adapter = adapterForDomain(domain);
  const ownQuery = Object.fromEntries(
    Object.entries(raw).filter(
      ([key]) =>
        key !== catalogDatasetIdQueryKey &&
        key !== bboxQueryKey &&
        key !== searchQueryKey &&
        !appQueryKeys.includes(key) &&
        !adapter?.pageParameters.includes(key)
    )
  );
  // A single record is read by id, the filter that selects the dataset's
  // records does not apply
  if (id != null) {
    return ownQuery;
  }
  const apiQuery = mergeFixedQuery(
    ownQuery,
    query?.fixed,
    adapter?.combinableParameters
  ).query;

  const search = stringifyQueryValue(raw[searchQueryKey])?.trim();
  const bbox = parseBbox(raw[bboxQueryKey]);
  if (adapter == null || (!search && bbox == null)) {
    return apiQuery;
  }

  const flatQuery = stringifyRouteQuery(apiQuery);
  const searched = search ? adapter.applySearch(flatQuery, search) : flatQuery;
  return bbox == null ? searched : adapter.applyArea(searched, bbox);
};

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
