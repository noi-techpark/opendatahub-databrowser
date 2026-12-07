// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { viewRegistry } from '../datasets/config/registry/viewRegistry';
import { resolveView } from '../datasets/config/registry/resolveView';
import { ViewRegistry } from '../datasets/config/registry/types';
import { resolveViewer } from './viewerLookup';
import { ViewerResolution } from './viewerContract';
import { pickLocalized } from './localized';
import { searchWords } from '@/components/utils/searchTerm';
import { toolsForCatalogDataset } from './toolLinks';
import { catalogDatasetMatches, matchScore } from './catalogDatasetMatch';
import { CatalogTool, CollectionSummary, CatalogDatasetSummary } from './types';

export interface CatalogDatasetOption {
  id: string;
  title: string;
  entity?: string;
  nature: string;
  deprecated: boolean;
  // Why the databrowser cannot open the dataset, absent when it can
  unavailable?: Exclude<ViewerResolution['kind'], 'viewer'> | 'no-view';
  viewKey?: string;
  tools: CatalogTool[];
  summary: CatalogDatasetSummary;
}

/** Why the databrowser cannot open a dataset, as a message key. */
export const unavailableMessage = (
  unavailable: NonNullable<CatalogDatasetOption['unavailable']>
): string =>
  unavailable === 'unsupported-nature' || unavailable === 'unsupported-format'
    ? 'catalog.picker.notSupportedYet'
    : 'catalog.picker.noView';

export interface CollectionOption {
  id: string;
  title: string;
  // The fixed categories of the catalog the collection is in
  categories: string[];
  catalogDatasets: CatalogDatasetOption[];
  openable: CatalogDatasetOption[];
}

const compareText = (a: string, b: string) => a.localeCompare(b);

const toCatalogDatasetOption = (
  summary: CatalogDatasetSummary,
  registry: ViewRegistry,
  tools: CatalogTool[],
  language: string,
  databrowserToolId: string | undefined
): CatalogDatasetOption => {
  const viewerResolution = resolveViewer(summary);
  const configured =
    viewerResolution.kind === 'viewer' &&
    viewerResolution.viewer.family != null;
  const resolution = configured ? resolveView(registry, summary) : undefined;
  const unavailable =
    viewerResolution.kind !== 'viewer'
      ? viewerResolution.kind
      : resolution?.level === 'none'
        ? 'no-view'
        : undefined;
  const openable = unavailable == null;

  return {
    id: summary.id,
    title: pickLocalized(summary.title, language) ?? summary.id,
    entity: summary.standard.entity,
    nature: summary.nature,
    deprecated: summary.lifecycle === 'deprecated',
    unavailable,
    viewKey: resolution?.key,
    tools: openable
      ? []
      : toolsForCatalogDataset(tools, summary, databrowserToolId),
    summary,
  };
};

/**
 * The two levels of the collection selector. A collection is listed when it has at
 * least one dataset the databrowser can open, and "can open" is decided
 * by the same view resolution the table page uses.
 */
export const buildCollectionOptions = (
  collections: CollectionSummary[],
  catalogDatasets: CatalogDatasetSummary[],
  tools: CatalogTool[],
  language: string,
  databrowserToolId?: string,
  registry: ViewRegistry = viewRegistry
): CollectionOption[] => {
  const titles = new Map(
    collections.map((collection) => [
      collection.id,
      pickLocalized(collection.detail, language)?.title ?? collection.id,
    ])
  );
  const categoriesOf = new Map(
    collections.map((collection) => [collection.id, collection.categories])
  );

  const byCollection = Map.groupBy(
    catalogDatasets.filter(({ lifecycle }) => lifecycle !== 'retired'),
    ({ collectionId }) => collectionId
  );

  return [...byCollection]
    .map(([id, members]) => {
      const options = members
        .map((member) =>
          toCatalogDatasetOption(
            member,
            registry,
            tools,
            language,
            databrowserToolId
          )
        )
        .sort(
          (a, b) =>
            Number(a.unavailable != null) - Number(b.unavailable != null) ||
            compareText(a.title, b.title)
        );
      const openable = options.filter(({ unavailable }) => unavailable == null);
      return {
        id,
        title: titles.get(id) ?? id,
        categories: categoriesOf.get(id) ?? [],
        catalogDatasets: options,
        openable,
      };
    })
    .filter(({ openable }) => openable.length > 0)
    .sort((a, b) => compareText(a.title, b.title));
};

export interface CollectionMatch {
  collection: CollectionOption;
  // The datasets to list: all of them without a search, else only
  // those it found
  catalogDatasets: CatalogDatasetOption[];
  // The datasets the search found, empty without a search
  matched: ReadonlySet<string>;
}

/**
 * The collections with a dataset that matches the search, each with only
 * those datasets; every collection whole for a blank search. Closer matches
 * come first, collections and datasets alike, else the order stays.
 */
export const searchCollectionOptions = (
  options: readonly CollectionOption[],
  rawTerm: string
): CollectionMatch[] => {
  const words = searchWords(rawTerm);
  if (words.length === 0) {
    return options.map((collection) => ({
      collection,
      catalogDatasets: collection.catalogDatasets,
      matched: new Set(),
    }));
  }
  const ranked = options.flatMap((collection) => {
    const scored = collection.catalogDatasets
      .filter((option) => catalogDatasetMatches(words, collection, option))
      .map((option) => ({
        option,
        score: matchScore(words, collection, option),
      }))
      .sort((a, b) => b.score - a.score);
    if (scored.length === 0) return [];
    const found = scored.map(({ option }) => option);
    return [
      {
        score: scored[0].score,
        match: {
          collection,
          catalogDatasets: found,
          matched: new Set(found.map(({ id }) => id)),
        },
      },
    ];
  });
  return ranked.sort((a, b) => b.score - a.score).map(({ match }) => match);
};
