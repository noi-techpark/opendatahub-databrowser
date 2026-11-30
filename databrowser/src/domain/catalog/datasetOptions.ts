// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { viewRegistry } from '../datasets/config/registry/viewRegistry';
import { resolveView } from '../datasets/config/registry/resolveView';
import { ViewRegistry } from '../datasets/config/registry/types';
import { resolveViewer } from './viewerLookup';
import { ViewerResolution } from './viewerContract';
import { pickLocalized } from './localized';
import { toolsForDistribution } from './toolLinks';
import { CatalogTool, DatasetSummary, DistributionSummary } from './types';

export interface DistributionOption {
  id: string;
  title: string;
  entity?: string;
  nature: string;
  deprecated: boolean;
  // Why the databrowser cannot open the distribution, absent when it can
  unavailable?: Exclude<ViewerResolution['kind'], 'viewer'> | 'no-view';
  // The distribution opens in the body of a catalog format, not in a
  // configured view of one of the legacy content and timeseries APIs
  catalogFormat: boolean;
  viewKey?: string;
  tools: CatalogTool[];
  summary: DistributionSummary;
}

export interface DatasetOption {
  id: string;
  title: string;
  distributions: DistributionOption[];
  openable: DistributionOption[];
  // At least one openable distribution is in a catalog format
  catalogFormat: boolean;
}

const compareText = (a: string, b: string) => a.localeCompare(b);

// Catalog formats come first: they are what people look for, the legacy
// content and timeseries distributions follow
const catalogFirst = (a: { catalogFormat: boolean }, b: typeof a) =>
  Number(b.catalogFormat) - Number(a.catalogFormat);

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
  const catalogFormat = viewerResolution.kind === 'viewer' && !configured;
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
    catalogFormat,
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
            catalogFirst(a, b) ||
            compareText(a.title, b.title)
        );
      const openable = options.filter(({ unavailable }) => unavailable == null);
      return {
        id,
        title: titles.get(id) ?? id,
        distributions: options,
        openable,
        catalogFormat: openable.some(({ catalogFormat }) => catalogFormat),
      };
    })
    .filter(({ openable }) => openable.length > 0)
    .sort((a, b) => catalogFirst(a, b) || compareText(a.title, b.title));
};
