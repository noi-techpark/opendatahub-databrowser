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
import { toolsForDistribution } from './toolLinks';
import { distributionMatches, matchScore } from './distributionMatch';
import { CatalogTool, DatasetSummary, DistributionSummary } from './types';

export interface DistributionOption {
  id: string;
  title: string;
  entity?: string;
  nature: string;
  deprecated: boolean;
  // Why the databrowser cannot open the distribution, absent when it can
  unavailable?: Exclude<ViewerResolution['kind'], 'viewer'> | 'no-view';
  viewKey?: string;
  tools: CatalogTool[];
  summary: DistributionSummary;
}

/** Why the databrowser cannot open a distribution, as a message key. */
export const unavailableMessage = (
  unavailable: NonNullable<DistributionOption['unavailable']>
): string =>
  unavailable === 'unsupported-nature' || unavailable === 'unsupported-format'
    ? 'catalog.picker.notSupportedYet'
    : 'catalog.picker.noView';

export interface DatasetOption {
  id: string;
  title: string;
  // The fixed categories of the catalog the dataset is in
  categories: string[];
  distributions: DistributionOption[];
  openable: DistributionOption[];
}

const compareText = (a: string, b: string) => a.localeCompare(b);

const toDistributionOption = (
  summary: DistributionSummary,
  registry: ViewRegistry,
  tools: CatalogTool[],
  language: string,
  databrowserToolId: string | undefined
): DistributionOption => {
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
      : toolsForDistribution(tools, summary, databrowserToolId),
    summary,
  };
};

/**
 * The two levels of the dataset selector. A dataset is listed when it has at
 * least one distribution the databrowser can open, and "can open" is decided
 * by the same view resolution the table page uses.
 */
export const buildDatasetOptions = (
  datasets: DatasetSummary[],
  distributions: DistributionSummary[],
  tools: CatalogTool[],
  language: string,
  databrowserToolId?: string,
  registry: ViewRegistry = viewRegistry
): DatasetOption[] => {
  const titles = new Map(
    datasets.map((dataset) => [
      dataset.id,
      pickLocalized(dataset.detail, language)?.title ?? dataset.id,
    ])
  );
  const categoriesOf = new Map(
    datasets.map((dataset) => [dataset.id, dataset.categories])
  );

  const byDataset = Map.groupBy(
    distributions.filter(({ lifecycle }) => lifecycle !== 'retired'),
    ({ datasetId }) => datasetId
  );

  return [...byDataset]
    .map(([id, members]) => {
      const options = members
        .map((member) =>
          toDistributionOption(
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
        distributions: options,
        openable,
      };
    })
    .filter(({ openable }) => openable.length > 0)
    .sort((a, b) => compareText(a.title, b.title));
};

export interface DatasetMatch {
  dataset: DatasetOption;
  // The distributions to list: all of them without a search, else only
  // those it found
  distributions: DistributionOption[];
  // The distributions the search found, empty without a search
  matched: ReadonlySet<string>;
}

/**
 * The datasets with a distribution that matches the search, each with only
 * those distributions; every dataset whole for a blank search. Closer matches
 * come first, datasets and distributions alike, else the order stays.
 */
export const searchDatasetOptions = (
  options: readonly DatasetOption[],
  rawTerm: string
): DatasetMatch[] => {
  const words = searchWords(rawTerm);
  if (words.length === 0) {
    return options.map((dataset) => ({
      dataset,
      distributions: dataset.distributions,
      matched: new Set(),
    }));
  }
  const ranked = options.flatMap((dataset) => {
    const scored = dataset.distributions
      .filter((option) => distributionMatches(words, dataset, option))
      .map((option) => ({ option, score: matchScore(words, dataset, option) }))
      .sort((a, b) => b.score - a.score);
    if (scored.length === 0) return [];
    const found = scored.map(({ option }) => option);
    return [
      {
        score: scored[0].score,
        match: {
          dataset,
          distributions: found,
          matched: new Set(found.map(({ id }) => id)),
        },
      },
    ];
  });
  return ranked.sort((a, b) => b.score - a.score).map(({ match }) => match);
};
