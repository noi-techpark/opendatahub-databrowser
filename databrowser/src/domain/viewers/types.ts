// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component } from 'vue';
import type { DistributionAdapter } from '../catalog/adapters';
import type { CatalogNature, Distribution } from '../catalog/types';
import type { HeaderCapabilities } from '../datasets/ui/header/headerCapabilities';

export type Lazy = () => Promise<Component>;

/** The catalog facts a registry row is keyed by. */
export type ViewerDistribution = Pick<Distribution, 'standard' | 'nature'> &
  Partial<Pick<Distribution, 'mediaType'>>;

export interface Capabilities extends HeaderCapabilities {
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
