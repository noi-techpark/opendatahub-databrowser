// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  computeAccessLocation,
  type AccessLocation,
} from '../catalog/accessLocation';
import { adapters } from '../catalog/adapters';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from '../catalog/catalogLocation';
import {
  findCatalogDatasetsForRoute,
  sameQueryValue,
  withoutFixedQuery,
} from '../catalog/catalogDatasetLookup';
import type { CatalogDatasetSummary } from '../catalog/types';
import { liveFeed } from '../viewers/catalogDatasetLiveFeed';
import { resolveViewer } from '../viewers/registry';

// Its viewer reads the access URL itself, so the URL names the whole feed
const isFeed = (catalogDataset: CatalogDatasetSummary) => {
  const resolution = resolveViewer(catalogDataset);
  return resolution.kind === 'viewer' && resolution.viewer.capabilities.feed;
};

const parseHttpUrl = (value: string): URL | undefined => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url : undefined;
  } catch {
    return undefined;
  }
};

export const isPastedUrl = (value: string) =>
  parseHttpUrl(value.trim()) != null;

export interface PastedUrlTarget {
  catalogDataset: CatalogDatasetSummary;
  location:
    | ReturnType<typeof computeCatalogTableLocation>
    | ReturnType<typeof computeCatalogRecordLocation>;
}

function feedsAt(
  catalogDatasets: CatalogDatasetSummary[],
  access: AccessLocation
): CatalogDatasetSummary[] {
  const path = access.pathSegments.join('/');
  const candidates = catalogDatasets.flatMap((catalogDataset) => {
    if (!isFeed(catalogDataset)) return [];
    const fixed = computeAccessLocation(catalogDataset.accessURL);
    const fixedPairs = Object.entries(fixed.query);
    const matches =
      fixed.pathSegments.join('/') === path &&
      fixedPairs.every(([key, value]) =>
        sameQueryValue(access.query[key], value)
      );
    return matches ? [{ catalogDataset, specificity: fixedPairs.length }] : [];
  });
  // Feeds on one path differ by their fixed query (SIRI's datasetId), so the
  // feed fixing the most pairs is the one asked for, as for legacy routes
  const best = Math.max(0, ...candidates.map(({ specificity }) => specificity));
  return candidates
    .filter(({ specificity }) => specificity === best)
    .map(({ catalogDataset }) => catalogDataset);
}

function tableTargets(
  catalogDatasets: CatalogDatasetSummary[],
  access: AccessLocation
): PastedUrlTarget[] {
  return adapters.flatMap(({ domain, combinableParameters }) =>
    findCatalogDatasetsForRoute(
      catalogDatasets,
      domain,
      access.pathSegments,
      access.query
    ).map((catalogDataset) => ({
      catalogDataset,
      location: computeCatalogTableLocation(
        catalogDataset.id,
        withoutFixedQuery(
          access.query,
          catalogDataset.accessURL,
          combinableParameters
        )
      ),
    }))
  );
}

// A feed the map cannot draw opens its dataset page, which has no viewer
// for its standard yet and links it in the catalog; the query is the feed's own
const feedPages = (feeds: CatalogDatasetSummary[]): PastedUrlTarget[] =>
  feeds.map((catalogDataset) => ({
    catalogDataset,
    location: computeCatalogTableLocation(catalogDataset.id, {}),
  }));

// A child path is a record only where the API family reads records at the
// dataset's path plus the id; elsewhere it is another endpoint. The
// catalog summary carries no such fact, so it comes from the adapter of the
// dataset's standard.
function recordTargets(
  catalogDatasets: CatalogDatasetSummary[],
  access: AccessLocation
): PastedUrlTarget[] {
  const recordId = access.pathSegments.at(-1);
  if (recordId == null || access.pathSegments.length < 2) return [];
  const parent = access.pathSegments.slice(0, -1);
  return adapters
    .filter(({ recordPath }) => recordPath)
    .flatMap(({ domain }) =>
      findCatalogDatasetsForRoute(catalogDatasets, domain, parent, access.query)
    )
    .map((catalogDataset) => ({
      catalogDataset,
      location: computeCatalogRecordLocation(
        catalogDataset.id,
        recordId,
        withoutFixedQuery(access.query, catalogDataset.accessURL)
      ),
    }));
}

export function resolvePastedUrl(
  value: string,
  catalogDatasets: CatalogDatasetSummary[]
) {
  const url = parseHttpUrl(value);
  if (url == null) return undefined;
  let access: AccessLocation;
  try {
    access = computeAccessLocation(url.href);
  } catch {
    return undefined;
  }
  const sameHost = catalogDatasets.filter(
    (d) => parseHttpUrl(d.accessURL)?.host === url.host
  );
  const feeds = feedsAt(sameHost, access);
  const shown = feeds.filter((d) => liveFeed(d) != null);
  if (shown.length === 1)
    return { kind: 'live' as const, catalogDataset: shown[0] };
  const table = feeds.length
    ? feedPages(feeds)
    : tableTargets(sameHost, access);
  const targets = table.length ? table : recordTargets(sameHost, access);
  if (!targets.length) return undefined;
  return targets.length === 1
    ? { kind: 'match' as const, ...targets[0] }
    : { kind: 'chooser' as const, targets };
}
