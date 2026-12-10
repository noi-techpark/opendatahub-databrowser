// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component } from 'vue';
import type { CatalogDatasetAdapter } from './adapters';
import type { CatalogNature, CatalogDataset } from './types';

export type Lazy = () => Promise<Component>;

/** The catalog facts a registry row is keyed by. */
export type ViewerCatalogDataset = Pick<CatalogDataset, 'standard' | 'nature'> &
  Partial<Pick<CatalogDataset, 'mediaType'>>;

/** The controls of the header a body offers; a viewer declares them. */
export interface HeaderCapabilities {
  export: boolean; // Export panel
  edit: boolean; // Edit, New, Duplicate, Delete (with a token)
  languages: boolean; // language picker and the `language` key
  search: boolean; // header search box
  filters: boolean; // Filters toolbox section and filter chips
  columns: boolean; // View (authored/generated) and Attributes
  pin: boolean; // Pin to dashboard: only a list page, the console refuses a record URL
}

export interface Capabilities extends HeaderCapabilities {
  // What the charts page draws of a record: the record as a series, the
  // series of the record as a station, or nothing
  charts: 'series' | 'stations' | 'none';
  // The body reads the access URL in the browser as one feed, so a pasted
  // copy of that URL opens its dataset
  feed: boolean;
}

export interface Viewer {
  // unique among the viewers
  id: string;
  // set for the configured bodies (TableView, DetailView)
  family?: CatalogDatasetAdapter['id'];
  body: { list: Lazy; record?: Lazy };
  // What both bodies receive as props; defineViewer checks them against
  // the props the bodies declare
  props: object;
  // Every record body brings its own record sub-bar, so the shell renders
  // none and loads no configured record
  ownsRecordNavigation: boolean;
  capabilities: Capabilities;
  // What a record body of its own shows of the header instead, where it
  // differs: search and filters of the list mean nothing on one record
  recordCapabilities?: Partial<HeaderCapabilities>;
}

export type ViewerResolution =
  | { kind: 'viewer'; viewer: Viewer }
  | { kind: 'unsupported-standard'; standard: string }
  | { kind: 'unsupported-nature'; standard: string; nature: CatalogNature }
  // a nature it takes, in a media type or of an entity no row names
  | { kind: 'unsupported-format'; standard: string };
