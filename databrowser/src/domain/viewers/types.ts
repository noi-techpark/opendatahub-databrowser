// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component, Ref } from 'vue';
import type { DistributionAdapter } from '../catalog/adapters';
import type { CatalogNature, Distribution } from '../catalog/types';

export type Lazy = () => Promise<Component>;

export type RealtimeEntity = 'vehicles' | 'trips' | 'alerts';

export type ViewerDistribution = Pick<Distribution, 'standard' | 'nature'> &
  Partial<Pick<Distribution, 'mediaType' | 'accessURL'>>;

// Omitted lists take every value
export interface ViewerMatch {
  standard: string;
  natures?: readonly CatalogNature[];
  // without parameters, in lower case
  mediaTypes?: readonly string[];
  entities?: readonly RealtimeEntity[];
}

export interface Capabilities {
  export: boolean; // Export panel
  edit: boolean; // Edit, New, Duplicate, Delete (with a token)
  languages: boolean; // language picker and the `language` key
  search: boolean; // header search box
  filters: boolean; // Filters toolbox section and filter chips
  columns: boolean; // View (authored/generated) and Attributes
  charts: boolean; // its records are series the charts page draws and inspects
}

export interface Viewer {
  // kebab; also the i18n namespace viewers.<id>
  id: string;
  // set for the configured bodies (TableView, DetailView)
  family?: DistributionAdapter['id'];
  match: ViewerMatch;
  body: { list: Lazy; record?: Lazy };
  // The record body brings its own record sub-bar for this record, so the
  // shell renders none and loads no configured record. Known from the route
  // alone, before the body mounts
  ownsRecordNavigation?: (
    recordId: string,
    distribution: Pick<Distribution, 'standard'>
  ) => boolean;
  capabilities: Capabilities;
}

export type ViewerResolution =
  | { kind: 'viewer'; viewer: Viewer }
  | { kind: 'unsupported-standard'; standard: string }
  | { kind: 'unsupported-nature'; standard: string; nature: CatalogNature }
  // a nature it takes, in a media type or of an entity no viewer reads
  | { kind: 'unsupported-format'; standard: string };

/** Bindings a body hands the header; `provideBodyHeader()` in the body, `useBodyHeader()` in the header. */
export interface BodyHeader {
  search?: Ref<string | undefined>; // two-way, on the body's own URL key
  activeFilters?: Ref<number>;
  exportUrl?: Ref<string | undefined>;
}
