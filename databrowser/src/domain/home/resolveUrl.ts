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
  findDistributionsForRoute,
  sameQueryValue,
  withoutFixedQuery,
} from '../catalog/distributionLookup';
import type { DistributionSummary } from '../catalog/types';
import { liveFeed } from '../viewers/distributionLiveFeed';
import { resolveViewer } from '../viewers/registry';

// Its viewer reads the access URL itself, so the URL names the whole feed
const isFeed = (distribution: DistributionSummary) => {
  const resolution = resolveViewer(distribution);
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
  distribution: DistributionSummary;
  location:
    | ReturnType<typeof computeCatalogTableLocation>
    | ReturnType<typeof computeCatalogRecordLocation>;
}

function feedsAt(
  distributions: DistributionSummary[],
  access: AccessLocation
): DistributionSummary[] {
  const path = access.pathSegments.join('/');
  const candidates = distributions.flatMap((distribution) => {
    if (!isFeed(distribution)) return [];
    const fixed = computeAccessLocation(distribution.accessURL);
    const fixedPairs = Object.entries(fixed.query);
    const matches =
      fixed.pathSegments.join('/') === path &&
      fixedPairs.every(([key, value]) =>
        sameQueryValue(access.query[key], value)
      );
    return matches ? [{ distribution, specificity: fixedPairs.length }] : [];
  });
  // Feeds on one path differ by their fixed query (SIRI's datasetId), so the
  // feed fixing the most pairs is the one asked for, as for legacy routes
  const best = Math.max(0, ...candidates.map(({ specificity }) => specificity));
  return candidates
    .filter(({ specificity }) => specificity === best)
    .map(({ distribution }) => distribution);
}

function tableTargets(
  distributions: DistributionSummary[],
  access: AccessLocation
): PastedUrlTarget[] {
  return adapters.flatMap(({ domain, combinableParameters }) =>
    findDistributionsForRoute(
      distributions,
      domain,
      access.pathSegments,
      access.query
    ).map((distribution) => ({
      distribution,
      location: computeCatalogTableLocation(
        distribution.id,
        withoutFixedQuery(
          access.query,
          distribution.accessURL,
          combinableParameters
        )
      ),
    }))
  );
}

// A feed the map cannot draw opens its distribution page, which has no viewer
// for its standard yet and links it in the catalog; the query is the feed's own
const feedPages = (feeds: DistributionSummary[]): PastedUrlTarget[] =>
  feeds.map((distribution) => ({
    distribution,
    location: computeCatalogTableLocation(distribution.id, {}),
  }));

// A child path is a record only where the API family reads records at the
// distribution's path plus the id; elsewhere it is another endpoint. The
// catalog summary carries no such fact, so it comes from the adapter of the
// distribution's standard.
function recordTargets(
  distributions: DistributionSummary[],
  access: AccessLocation
): PastedUrlTarget[] {
  const recordId = access.pathSegments.at(-1);
  if (recordId == null || access.pathSegments.length < 2) return [];
  const parent = access.pathSegments.slice(0, -1);
  return adapters
    .filter(({ recordPath }) => recordPath)
    .flatMap(({ domain }) =>
      findDistributionsForRoute(distributions, domain, parent, access.query)
    )
    .map((distribution) => ({
      distribution,
      location: computeCatalogRecordLocation(
        distribution.id,
        recordId,
        withoutFixedQuery(access.query, distribution.accessURL)
      ),
    }));
}

export function resolvePastedUrl(
  value: string,
  distributions: DistributionSummary[]
) {
  const url = parseHttpUrl(value);
  if (url == null) return undefined;
  let access: AccessLocation;
  try {
    access = computeAccessLocation(url.href);
  } catch {
    return undefined;
  }
  const sameHost = distributions.filter(
    (d) => parseHttpUrl(d.accessURL)?.host === url.host
  );
  const feeds = feedsAt(sameHost, access);
  const shown = feeds.filter((d) => liveFeed(d) != null);
  if (shown.length === 1)
    return { kind: 'live' as const, distribution: shown[0] };
  const table = feeds.length
    ? feedPages(feeds)
    : tableTargets(sameHost, access);
  const targets = table.length ? table : recordTargets(sameHost, access);
  if (!targets.length) return undefined;
  return targets.length === 1
    ? { kind: 'match' as const, ...targets[0] }
    : { kind: 'chooser' as const, targets };
}
