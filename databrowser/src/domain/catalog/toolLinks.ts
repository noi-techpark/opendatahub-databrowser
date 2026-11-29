// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CatalogTool, DistributionSummary } from './types';

// An empty or absent list applies to any value; a distribution without an
// entity fails a non-empty `entities` list
const applies = (list: readonly string[] | undefined, value?: string) =>
  list == null || list.length === 0 || (value != null && list.includes(value));

/**
 * Tools that can open a distribution, matched on its standard, nature and
 * entity as in the catalog contract (`ToolAppliesTo`).
 */
export const toolsForDistribution = (
  tools: CatalogTool[],
  distribution: Pick<DistributionSummary, 'standard' | 'nature'>,
  excludeToolId?: string
): CatalogTool[] =>
  tools.filter(
    ({ id, appliesTo }) =>
      id !== excludeToolId &&
      applies(appliesTo.standards, distribution.standard.name) &&
      applies(appliesTo.natures, distribution.nature) &&
      applies(appliesTo.entities, distribution.standard.entity)
  );

/**
 * Fill the placeholders of a tool URL template. `{accessPath}` is the path and
 * query of the `accessURL` without its leading slash and is not encoded, all
 * other values are URL-encoded.
 */
export const fillToolUrl = (
  template: string,
  distribution: Pick<DistributionSummary, 'id' | 'datasetId' | 'accessURL'>,
  recordId?: string
): string => {
  const access = new URL(distribution.accessURL);
  const accessPath = `${access.pathname.replace(/^\//, '')}${access.search}`;

  const values: Record<string, string> = {
    distributionId: encodeURIComponent(distribution.id),
    datasetId: encodeURIComponent(distribution.datasetId),
    accessURL: encodeURIComponent(distribution.accessURL),
    accessPath,
    recordId: recordId == null ? '' : encodeURIComponent(recordId),
  };

  return template.replace(
    /\{(\w+)\}/g,
    (placeholder, name: string) => values[name] ?? placeholder
  );
};
