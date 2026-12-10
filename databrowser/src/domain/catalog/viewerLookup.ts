// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CatalogDatasetAdapter } from './adapters';
import type { PageKind } from './pageKind';
import type {
  Capabilities,
  ViewerCatalogDataset,
  ViewerResolution,
} from './viewerContract';

/**
 * What the catalog needs to know of the viewers. The viewers import the
 * catalog, so the registry hands this over at wiring time (appExtensions.ts)
 * instead of the catalog importing the registry.
 */
export interface ViewerLookup {
  resolve: (catalogDataset: ViewerCatalogDataset) => ViewerResolution;
  // The capabilities of the configured body of an API family on a page
  familyCapabilities: (
    family: CatalogDatasetAdapter['id'],
    page: PageKind | undefined
  ) => Capabilities;
  // Standards whose datasets the databrowser lists
  standards: readonly string[];
}

// Functions that take no component context (route targets, collection options)
// read the lookup, so it is module state
let registered: ViewerLookup | undefined;

/** Wiring installs the lookup once; installing the same one again is a no-op. */
export const registerViewerLookup = (lookup: ViewerLookup): void => {
  if (registered != null && registered !== lookup) {
    throw new Error('A different viewer lookup is already registered');
  }
  registered = lookup;
};

const lookup = (): ViewerLookup => {
  if (registered == null) {
    throw new Error('No viewer lookup is registered: install appExtensions');
  }
  return registered;
};

export const resolveViewer = (
  catalogDataset: ViewerCatalogDataset
): ViewerResolution => lookup().resolve(catalogDataset);

export const familyCapabilities = (
  family: CatalogDatasetAdapter['id'],
  page: PageKind | undefined
): Capabilities => lookup().familyCapabilities(family, page);

export const listedStandards = (): readonly string[] => lookup().standards;
