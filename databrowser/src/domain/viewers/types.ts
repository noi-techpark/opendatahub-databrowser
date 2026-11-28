// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component, Ref } from 'vue';
import type { DistributionAdapter } from '../catalog/adapters';
import type { CatalogNature, Distribution } from '../catalog/types';

export type Lazy = () => Promise<Component>;

/** The catalog facts a registry row is keyed by. */
export type ViewerDistribution = Pick<Distribution, 'standard' | 'nature'> &
  Partial<Pick<Distribution, 'mediaType'>>;

export interface Capabilities {
  export: boolean; // Export panel
  edit: boolean; // Edit, New, Duplicate, Delete (with a token)
  languages: boolean; // language picker and the `language` key
  search: boolean; // header search box
  filters: boolean; // Filters toolbox section and filter chips
  columns: boolean; // View (authored/generated) and Attributes
  // What the charts page draws of a record: the record as a series, the
  // series of the record as a station, or nothing
  charts: 'series' | 'stations' | 'none';
  // The body reads the access URL in the browser as one feed, so a pasted
  // copy of that URL opens its distribution
  feed: boolean;
}

export interface Viewer {
  // unique among the viewers
  id: string;
  // set for the configured bodies (TableView, DetailView)
  family?: DistributionAdapter['id'];
  body: { list: Lazy; record?: Lazy };
  // What both bodies receive as props; defineViewer checks them against
  // the props the bodies declare
  props: object;
  // Every record body brings its own record sub-bar, so the shell renders
  // none and loads no configured record
  ownsRecordNavigation: boolean;
  capabilities: Capabilities;
}

export type ViewerResolution =
  | { kind: 'viewer'; viewer: Viewer }
  | { kind: 'unsupported-standard'; standard: string }
  | { kind: 'unsupported-nature'; standard: string; nature: CatalogNature }
  // a nature it takes, in a media type or of an entity no row names
  | { kind: 'unsupported-format'; standard: string };

/** Bindings a body hands the header; `provideBodyHeader()` in the body, `useBodyHeader()` in the header. */
export interface BodyHeader {
  search?: Ref<string | undefined>; // two-way, on the body's own URL key
  activeFilters?: Ref<number>;
  exportUrl?: Ref<string | undefined>;
}
