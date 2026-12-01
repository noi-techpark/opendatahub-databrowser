// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { matchesWords, searchWords } from '@/components/utils/searchTerm';
import type {
  DatasetMatch,
  DatasetOption,
  DistributionOption,
} from './datasetOptions';
import { listedStandards } from './viewerLookup';

/** The facets of the choose data view, each a property of the catalog lists. */
export const FACETS = ['category', 'nature', 'format', 'provider'] as const;
export type Facet = (typeof FACETS)[number];

export interface ChooseDataState {
  q: string;
  facets: Record<Facet, string[]>;
}

export const emptyChooseData = (): ChooseDataState => ({
  q: '',
  facets: { category: [], nature: [], format: [], provider: [] },
});

// The values of a facet one distribution has; the category is its dataset's
const distributionValues = (
  dataset: DatasetOption,
  option: DistributionOption,
  facet: Facet
): string[] => {
  switch (facet) {
    case 'category':
      return dataset.categories;
    case 'nature':
      return [option.nature];
    case 'format':
      return [option.summary.standard.name];
    case 'provider':
      return option.summary.providers.map(({ name }) => name);
  }
};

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
        matchesWords(
          words,
          dataset.title,
          option.title,
          option.id,
          ...option.summary.providers.map(({ name }) => name)
        )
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

// The catalog's own order of its fixed lists, as discovery lists them; the
// formats in the order of the viewers, and providers, which the catalog does
// not fix, by name
const ORDER: Partial<Record<Facet, () => readonly string[]>> = {
  category: () => [
    'mobility',
    'tourism',
    'environment',
    'agriculture',
    'municipality',
  ],
  nature: () => ['static', 'realtime', 'archive'],
  format: listedStandards,
};

/** Compares the values of a facet in the order the catalog lists them. */
export const byOrder = (facet: Facet) => (a: string, b: string) => {
  const order = ORDER[facet]?.() ?? [];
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
