// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { resolveViewer } from './viewerLookup';
import { ViewerResolution } from './viewerContract';
import { AccessQuery, computeAccessLocation } from './accessLocation';
import { adapterForFamily } from './adapters';
import { CatalogDataset } from './types';

export type UnsupportedResolution = Exclude<
  ViewerResolution,
  { kind: 'viewer' }
>;

export class UnsupportedCatalogDatasetError extends Error {
  constructor(public readonly resolution: UnsupportedResolution) {
    super(
      resolution.kind === 'unsupported-nature'
        ? `The databrowser does not show ${resolution.nature} datasets of the standard "${resolution.standard}" yet`
        : resolution.kind === 'unsupported-format'
          ? `The databrowser has no view yet for this kind of "${resolution.standard}" feed`
          : `The standard "${resolution.standard}" is not supported by the databrowser`
    );
  }
}

export interface CatalogDatasetTarget {
  catalogDatasetId: string;
  domain: string;
  pathSegments: string[];
  query: AccessQuery;
}

/**
 * Where a configured body reads the records of a dataset: the API family
 * of its viewer, the path and the fixed query computed from the `accessURL`.
 * A viewer without a family reads the dataset itself and has no target.
 */
export const computeCatalogDatasetTarget = (
  catalogDataset: Pick<
    CatalogDataset,
    'id' | 'standard' | 'nature' | 'accessURL'
  >,
  endpointURL?: string
): CatalogDatasetTarget | undefined => {
  const resolution = resolveViewer(catalogDataset);
  if (resolution.kind !== 'viewer') {
    throw new UnsupportedCatalogDatasetError(resolution);
  }
  const { family } = resolution.viewer;
  if (family == null) {
    return undefined;
  }

  const { pathSegments, query } = computeAccessLocation(
    catalogDataset.accessURL,
    endpointURL
  );

  return {
    catalogDatasetId: catalogDataset.id,
    domain: adapterForFamily(family).domain,
    pathSegments,
    query,
  };
};
