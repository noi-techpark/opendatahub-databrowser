// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Language, PropertyRow } from './types';

export interface DetailAction {
  kind: 'tool' | 'api' | 'catalog' | 'area' | 'table';
  toolId?: string;
  label: string;
  url: string;
  bbox?: string;
}

// What the detail panel shows; the map component builds it from the feature, the catalog and the tools.
export interface DetailView {
  mode: 'feature' | 'cluster';
  collection?: { title: string; color: string; letter: string };
  title: string;
  titleLang?: Language;
  id?: string;
  count: number;
  rows: PropertyRow[];
  members: { title: string; titleLang?: Language }[];
  canGoBack: boolean;
  canZoom: boolean;
  recordActions: DetailAction[];
  collectionActions: DetailAction[];
  areaActions: DetailAction[];
}
