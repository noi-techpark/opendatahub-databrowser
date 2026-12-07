// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  searchCollectionOptions,
  type CollectionOption,
  type CatalogDatasetOption,
} from './collectionOptions';
import { providerNamesOf } from './providers';
import { listedStandards } from './viewerLookup';

/** A facet of the choose data view, each a property of the catalog lists. */
interface FacetSpec {
  // Its parameter in the address
  urlKey: string;
  // The message key of its title
  titleKey: string;
  // The message key of a value's name; without one a value names itself
  labelKey?: (value: string) => string;
  // The values one dataset has
  valuesOf: (
    collection: CollectionOption,
    option: CatalogDatasetOption
  ) => string[];
  // The catalog's own order of its values; the rest follow by name
  order?: () => readonly string[];
}

// The facets in the order they are shown. The orders are the catalog's
// fixed lists as discovery shows them, the formats in the order of the
// viewers; providers, which the catalog does not fix, go by name
const facetTable = {
  category: {
    urlKey: 'cat',
    titleKey: 'catalog.choose.facet.category',
    labelKey: (value) => `home.categories.${value}`,
    valuesOf: (collection) => collection.categories,
    order: () => [
      'mobility',
      'tourism',
      'environment',
      'agriculture',
      'municipality',
    ],
  },
  nature: {
    urlKey: 'nat',
    titleKey: 'catalog.choose.facet.nature',
    labelKey: (value) => `catalog.picker.nature.${value}`,
    valuesOf: (_, option) => [option.nature],
    order: () => ['static', 'realtime', 'archive'],
  },
  format: {
    urlKey: 'fmt',
    titleKey: 'catalog.choose.facet.format',
    labelKey: (value) => `catalog.choose.format.${value}`,
    valuesOf: (_, option) => [option.summary.standard.name],
    order: listedStandards,
  },
  provider: {
    urlKey: 'prv',
    titleKey: 'catalog.choose.facet.provider',
    valuesOf: (_, option) => providerNamesOf(option.summary.providers),
  },
} satisfies Record<string, FacetSpec>;

export type Facet = keyof typeof facetTable;

export const FACETS = Object.keys(facetTable) as Facet[];

export const facetSpec = (facet: Facet): FacetSpec => facetTable[facet];

export interface ChooseDataState {
  q: string;
  facets: Record<Facet, string[]>;
}

export const emptyChooseData = (): ChooseDataState => ({
  q: '',
  facets: Object.fromEntries(
    FACETS.map((facet): [Facet, string[]] => [facet, []])
  ) as Record<Facet, string[]>,
});

const catalogDatasetValues = (
  collection: CollectionOption,
  option: CatalogDatasetOption,
  facet: Facet
): string[] => facetSpec(facet).valuesOf(collection, option);

type Chosen = ChooseDataState['facets'];

const passes = (
  collection: CollectionOption,
  option: CatalogDatasetOption,
  chosen: Chosen,
  except?: Facet
) =>
  FACETS.every((facet) => {
    const values = chosen[facet];
    if (facet === except || values.length === 0) return true;
    return catalogDatasetValues(collection, option, facet).some((value) =>
      values.includes(value)
    );
  });

/**
 * The collections as the chosen facets leave them: each with the datasets
 * that hold one chosen value of every facet, listed only while one of them
 * is a dataset the databrowser opens, as the selector lists the whole
 * catalog. A facet can be left out, for the counts of its own values.
 */
export const narrowCollections = (
  options: readonly CollectionOption[],
  chosen: Chosen,
  except?: Facet
): readonly CollectionOption[] => {
  if (FACETS.every((facet) => facet === except || chosen[facet].length === 0))
    return options;
  return options.flatMap((collection) => {
    const catalogDatasets = collection.catalogDatasets.filter((option) =>
      passes(collection, option, chosen, except)
    );
    const openable = catalogDatasets.filter(
      ({ unavailable }) => unavailable == null
    );
    return openable.length === 0
      ? []
      : [{ ...collection, catalogDatasets, openable }];
  });
};

/** Compares the values of a facet in the order the catalog lists them. */
const byOrder = (facet: Facet) => (a: string, b: string) => {
  const order = facetSpec(facet).order?.() ?? [];
  const at = (v: string) =>
    order.includes(v) ? order.indexOf(v) : order.length;
  return at(a) - at(b) || a.localeCompare(b);
};

export interface FacetValue {
  value: string;
  // Collections the selector would list with this value chosen as well
  count: number;
}

/**
 * Every value a facet has in the lists, with the collections the selector would
 * list with it chosen under the other choices and the search: counted from
 * the catalog, never assumed. Choosing a value lists a collection when one of
 * its datasets with the value can be opened and one is found.
 */
export const facetValues = (
  options: readonly CollectionOption[],
  state: ChooseDataState,
  facet: Facet
): FacetValue[] => {
  const all = new Set<string>();
  for (const collection of options) {
    for (const option of collection.catalogDatasets) {
      catalogDatasetValues(collection, option, facet).forEach((v) =>
        all.add(v)
      );
    }
  }
  const valuesOf = (collection: CollectionOption, of: CatalogDatasetOption[]) =>
    new Set(
      of.flatMap((option) => catalogDatasetValues(collection, option, facet))
    );
  const counts = new Map<string, number>();
  for (const { collection, catalogDatasets } of searchCollectionOptions(
    narrowCollections(options, state.facets, facet),
    state.q
  )) {
    const found = valuesOf(collection, catalogDatasets);
    for (const value of valuesOf(collection, collection.openable)) {
      if (found.has(value)) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...all]
    .sort(byOrder(facet))
    .map((value) => ({ value, count: counts.get(value) ?? 0 }));
};
