// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { pickLocalized } from '../catalog/localized';
import type {
  CollectionSummary,
  CatalogDatasetSummary,
} from '../catalog/types';
import { liveFeed } from '../viewers/catalogDatasetLiveFeed';
import { previewKeys } from './layers';

export const mappableCatalogDatasets = (
  collectionId: string,
  catalogDatasets: CatalogDatasetSummary[],
  collections: CollectionSummary[]
) => {
  const keys = new Set(
    collections
      .filter((d) => d.id === collectionId && d.preview)
      .flatMap((d) => previewKeys(d.preview!.tiles))
  );
  return catalogDatasets.filter(
    (d) =>
      d.collectionId === collectionId &&
      (d.nature === 'realtime' ? liveFeed(d) != null : keys.has(d.id))
  );
};

/** A collection, or one of its datasets, the rail is asked to show. */
export interface RailReveal {
  collectionId: string;
  catalogDatasetId?: string;
}

export interface RailMembers {
  /** Every dataset of the collection: those the map draws first, then the others by title. */
  catalogDatasets: CatalogDatasetSummary[];
  /** The ids of those the map draws; only they have a switch. */
  mappable: ReadonlySet<string>;
}

export const railMembers = (
  collectionId: string,
  catalogDatasets: CatalogDatasetSummary[],
  collections: CollectionSummary[],
  language: string
): RailMembers => {
  const drawn = mappableCatalogDatasets(
    collectionId,
    catalogDatasets,
    collections
  );
  const mappable = new Set(drawn.map((d) => d.id));
  const title = (d: CatalogDatasetSummary) =>
    pickLocalized(d.title, language) ?? d.id;
  const others = catalogDatasets
    .filter((d) => d.collectionId === collectionId && !mappable.has(d.id))
    .sort((a, b) => title(a).localeCompare(title(b)));
  return { catalogDatasets: [...drawn, ...others], mappable };
};

export const categories = (collections: CollectionSummary[]) =>
  [...new Set(collections.flatMap((d) => d.categories))].sort();

export const collectionsInCategory = (
  collections: CollectionSummary[],
  category?: string
) =>
  category
    ? collections.filter((d) => d.categories.includes(category))
    : collections;

export function collectionToggleState(
  catalogDatasets: CatalogDatasetSummary[],
  enabled: ReadonlySet<string>
): 'on' | 'partial' | 'off' {
  const count = catalogDatasets.filter((d) => enabled.has(d.id)).length;
  return count === 0
    ? 'off'
    : count === catalogDatasets.length
      ? 'on'
      : 'partial';
}

export function toggleCollection(
  catalogDatasets: CatalogDatasetSummary[],
  enabled: ReadonlySet<string>,
  on: boolean
): Set<string> {
  const next = new Set(enabled);
  for (const d of catalogDatasets) {
    if (on) next.add(d.id);
    else next.delete(d.id);
  }
  return next;
}

export const categoryLabelKey = (category: string) =>
  `home.categories.${category}`;

/**
 * One live feed at a time: of the feeds in `next`, the first one newly
 * switched on stays. The page is told which feed it displaced, or that a feed
 * asked for with it was left off.
 */
export function keepOneFeed(
  next: ReadonlySet<string>,
  previous: ReadonlySet<string>,
  live: ReadonlySet<string>
): { enabled: Set<string>; replaced?: string; refused: boolean } {
  const feeds = [...next].filter((id) => live.has(id));
  if (feeds.length < 2) return { enabled: new Set(next), refused: false };
  const kept = feeds.find((id) => !previous.has(id)) ?? feeds[0];
  const enabled = new Set(
    [...next].filter((id) => !live.has(id) || id === kept)
  );
  return {
    enabled,
    replaced: feeds.find((id) => id !== kept && previous.has(id)),
    refused: feeds.some((id) => id !== kept && !previous.has(id)),
  };
}
