// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// The parts of the OpenDataHub catalog API (contracts/catalog.openapi.yaml of
// the catalog repository) that the databrowser reads.

import standardNames from './standardNames.json';

export type Localized<T> = Partial<Record<string, T>>;

// Every `standard.name` the catalog contract enumerates, whether or not the
// databrowser has a viewer for it. The lint rule against comparing standard
// names reads the same file.
export const catalogStandardNames: readonly string[] = standardNames;

export const catalogNatures = ['static', 'realtime', 'archive'] as const;

export type CatalogNature = (typeof catalogNatures)[number];

export type CatalogLifecycle = 'beta' | 'supported' | 'deprecated' | 'retired';

export interface CatalogStandard {
  name: string;
  version?: string;
  entity?: string;
}

export interface CatalogProviderRef {
  // Absent for a free-text organisation
  id?: string;
  name: string;
}

export interface CatalogProvider {
  // Absent when the data names no organisation
  provider?: CatalogProviderRef;
  technicalProvider?: CatalogProviderRef;
  license?: string;
  closed: boolean;
  accessRequest?: string;
}

export interface CatalogDetail {
  title?: string;
  description?: string;
}

export interface CatalogDatasetSummary {
  id: string;
  collectionId: string;
  title: Localized<string>;
  standard: CatalogStandard;
  mediaType: string;
  nature: CatalogNature;
  lifecycle: CatalogLifecycle;
  providers: CatalogProvider[];
  closed: boolean;
  accessURL: string;
  health: string;
}

export interface CatalogDataset {
  id: string;
  collectionId: string;
  detail: Localized<CatalogDetail>;
  hasLanguage: string[];
  providers: CatalogProvider[];
  standard: CatalogStandard;
  mediaType: string;
  nature: CatalogNature;
  lifecycle: CatalogLifecycle;
  accessURL: string;
  accessService?: string;
  enhancement?: {
    recordCount?: number;
    preview?: CatalogPreview;
    // West, south, east and north of the dataset's geometry
    bbox?: [number, number, number, number];
  };
}

// Vector tiles of the dataset's geometry; realtime datasets have none
export interface CatalogPreview {
  tiles: string;
  layers: string[];
  minzoom: number;
  maxzoom: number;
}

export interface Collection {
  id: string;
  detail: Localized<CatalogDetail>;
  hasLanguage: string[];
  aliases?: string[];
  tags: string[];
  categories: string[];
  preview?: CatalogPreview;
}

export interface CollectionSummary {
  id: string;
  detail: Localized<CatalogDetail>;
  hasLanguage: string[];
  tags: string[];
  standards: string[];
  categories: string[];
  preview?: CatalogPreview;
}

export interface DataService {
  id: string;
  endpointURL: string;
  endpointDescription?: string;
}

export interface CatalogTool {
  id: string;
  detail: Localized<CatalogDetail>;
  urlTemplate: string;
  recordUrlTemplate?: string;
  appliesTo: {
    standards: string[];
    natures: CatalogNature[];
    // Compared exactly with `standard.entity`; absent or empty applies to any
    entities?: string[];
  };
}

export interface CatalogPage<T> {
  items: T[];
  pagenumber: number;
  totalPages: number;
}
