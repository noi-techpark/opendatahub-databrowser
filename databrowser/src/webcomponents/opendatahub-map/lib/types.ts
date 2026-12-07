// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export const languages = [
  'de',
  'it',
  'en',
  'nl',
  'cs',
  'pl',
  'fr',
  'ru',
  'ld',
] as const;
export type Language = (typeof languages)[number];

export interface Preview {
  tiles: string;
  layers: string[];
  minzoom: number;
  maxzoom: number;
}

export type Detail = Partial<
  Record<Language, { title: string; description?: string }>
>;
export type LocalizedLabel = Partial<Record<Language, string>>;

export interface Standard {
  name: string;
  version?: string;
  entity?: string;
}

export interface CollectionSummary {
  id: string;
  detail: Detail;
  preview?: Preview;
  bbox?: number[];
}

export interface DatasetRef {
  id: string;
  title: LocalizedLabel;
  standard: Standard;
  nature: string;
}

export interface CollectionDetail extends CollectionSummary {
  datasets: DatasetRef[];
}

export interface DatasetDetail {
  id: string;
  collectionId: string;
  detail: Detail;
  standard: Standard;
  nature: string;
  enhancement?: {
    preview?: Preview;
    recordCount?: number;
    bbox?: number[];
  };
}

export interface Tool {
  id: string;
  detail: Detail;
  icon?: string;
  urlTemplate: string;
  recordUrlTemplate?: string;
  areaUrlTemplate?: string;
  appliesTo: { standards: string[]; natures: string[]; entities?: string[] };
}

export interface DatasetMeta {
  id: string;
  collectionId: string;
  title: LocalizedLabel;
  standard: Standard;
  nature: string;
}

export type GeometryKind = 'point' | 'cluster' | 'line' | 'polygon';

export interface PropertyRow {
  key: string;
  label: string;
  value: string;
}

export interface FeatureDetail {
  id: string;
  title: string;
  titleLang?: Language;
  kind?: string;
  href?: string;
  key?: string;
  rows: PropertyRow[];
}

export interface ClusterMember {
  id: string;
  title: string;
  titleLang?: Language;
  key?: string;
  properties: Record<string, unknown>;
  detail: FeatureDetail;
}
