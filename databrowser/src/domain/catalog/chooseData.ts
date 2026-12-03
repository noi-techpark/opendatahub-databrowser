// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  searchDatasetOptions,
  type DatasetOption,
  type DistributionOption,
} from './datasetOptions';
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
  // The values one distribution has
  valuesOf: (dataset: DatasetOption, option: DistributionOption) => string[];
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
    valuesOf: (dataset) => dataset.categories,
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

const distributionValues = (
  dataset: DatasetOption,
  option: DistributionOption,
  facet: Facet
): string[] => facetSpec(facet).valuesOf(dataset, option);

type Chosen = ChooseDataState['facets'];

const passes = (
  dataset: DatasetOption,
  option: DistributionOption,
  chosen: Chosen,
  except?: Facet
) =>
  FACETS.every((facet) => {
    const values = chosen[facet];
    if (facet === except || values.length === 0) return true;
    return distributionValues(dataset, option, facet).some((value) =>
      values.includes(value)
    );
  });

/**
 * The datasets as the chosen facets leave them: each with the distributions
 * that hold one chosen value of every facet, listed only while one of them
 * is a distribution the databrowser opens, as the selector lists the whole
 * catalog. A facet can be left out, for the counts of its own values.
 */
export const narrowDatasets = (
  options: readonly DatasetOption[],
  chosen: Chosen,
  except?: Facet
): readonly DatasetOption[] => {
  if (FACETS.every((facet) => facet === except || chosen[facet].length === 0))
    return options;
  return options.flatMap((dataset) => {
    const distributions = dataset.distributions.filter((option) =>
      passes(dataset, option, chosen, except)
    );
    const openable = distributions.filter(
      ({ unavailable }) => unavailable == null
    );
    return openable.length === 0
      ? []
      : [{ ...dataset, distributions, openable }];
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
  // Datasets the selector would list with this value chosen as well
  count: number;
}

/**
 * Every value a facet has in the lists, with the datasets the selector would
 * list with it chosen under the other choices and the search: counted from
 * the catalog, never assumed. Choosing a value lists a dataset when one of
 * its distributions with the value can be opened and one is found.
 */
export const facetValues = (
  options: readonly DatasetOption[],
  state: ChooseDataState,
  facet: Facet
): FacetValue[] => {
  const all = new Set<string>();
  for (const dataset of options) {
    for (const option of dataset.distributions) {
      distributionValues(dataset, option, facet).forEach((v) => all.add(v));
    }
  }
  const valuesOf = (dataset: DatasetOption, of: DistributionOption[]) =>
    new Set(of.flatMap((option) => distributionValues(dataset, option, facet)));
  const counts = new Map<string, number>();
  for (const { dataset, distributions } of searchDatasetOptions(
    narrowDatasets(options, state.facets, facet),
    state.q
  )) {
    const found = valuesOf(dataset, distributions);
    for (const value of valuesOf(dataset, dataset.openable)) {
      if (found.has(value)) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...all]
    .sort(byOrder(facet))
    .map((value) => ({ value, count: counts.get(value) ?? 0 }));
};
