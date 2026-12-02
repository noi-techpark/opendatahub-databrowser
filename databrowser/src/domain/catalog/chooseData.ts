// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { searchWords } from '@/components/utils/searchTerm';
import type {
  DatasetMatch,
  DatasetOption,
  DistributionOption,
} from './datasetOptions';
import { distributionMatches } from './distributionMatch';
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
    valuesOf: (_, option) => option.summary.providers.map(({ name }) => name),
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

const passes = (
  dataset: DatasetOption,
  option: DistributionOption,
  state: ChooseDataState,
  except?: Facet
) =>
  FACETS.every((facet) => {
    const chosen = state.facets[facet];
    if (facet === except || chosen.length === 0) return true;
    return distributionValues(dataset, option, facet).some((value) =>
      chosen.includes(value)
    );
  });

/**
 * The datasets with a distribution that holds every word of the search and
 * one chosen value of every facet, each with those distributions. A facet
 * can be left out, for the counts of its own values.
 */
export const chooseDatasets = (
  options: readonly DatasetOption[],
  state: ChooseDataState,
  except?: Facet
): DatasetMatch[] => {
  const words = searchWords(state.q);
  return options.flatMap((dataset) => {
    const found = dataset.distributions.filter(
      (option) =>
        passes(dataset, option, state, except) &&
        distributionMatches(words, dataset, option)
    );
    // A dataset is listed for what the databrowser can open
    return found.some(({ unavailable }) => unavailable == null)
      ? [
          {
            dataset,
            distributions: found,
            matched: new Set(words.length > 0 ? found.map(({ id }) => id) : []),
          },
        ]
      : [];
  });
};

/** Compares the values of a facet in the order the catalog lists them. */
export const byOrder = (facet: Facet) => (a: string, b: string) => {
  const order = facetSpec(facet).order?.() ?? [];
  const at = (v: string) =>
    order.includes(v) ? order.indexOf(v) : order.length;
  return at(a) - at(b) || a.localeCompare(b);
};

export interface FacetValue {
  value: string;
  // Datasets the view would list with this value chosen as well
  count: number;
}

/**
 * Every value a facet has in the lists, with the datasets it would list
 * under the other choices: counted from the catalog, never assumed.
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
  const counts = new Map<string, number>();
  for (const { dataset, distributions } of chooseDatasets(
    options,
    state,
    facet
  )) {
    const values = new Set(
      distributions.flatMap((option) =>
        distributionValues(dataset, option, facet)
      )
    );
    values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  }
  return [...all]
    .sort(byOrder(facet))
    .map((value) => ({ value, count: counts.get(value) ?? 0 }));
};

/** Whether nothing is searched or chosen: the view browses. */
export const isBrowsing = (state: ChooseDataState): boolean =>
  state.q.trim() === '' && FACETS.every((f) => state.facets[f].length === 0);
