// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CatalogTool, CatalogDatasetSummary } from './types';

// An empty or absent list applies to any value; a dataset without an
// entity fails a non-empty `entities` list
const applies = (list: readonly string[] | undefined, value?: string) =>
  list == null || list.length === 0 || (value != null && list.includes(value));

/**
 * Tools that can open a dataset, matched on its standard, nature and
 * entity as in the catalog contract (`ToolAppliesTo`).
 */
export const toolsForCatalogDataset = (
  tools: CatalogTool[],
  catalogDataset: Pick<CatalogDatasetSummary, 'standard' | 'nature'>,
  excludeToolId?: string
): CatalogTool[] =>
  tools.filter(
    ({ id, appliesTo }) =>
      id !== excludeToolId &&
      applies(appliesTo.standards, catalogDataset.standard.name) &&
      applies(appliesTo.natures, catalogDataset.nature) &&
      applies(appliesTo.entities, catalogDataset.standard.entity)
  );

/**
 * Fill the placeholders of a tool URL template. `{accessPath}` is the path and
 * query of the `accessURL` without its leading slash and is not encoded, all
 * other values are URL-encoded.
 */
export const fillToolUrl = (
  template: string,
  catalogDataset: Pick<
    CatalogDatasetSummary,
    'id' | 'collectionId' | 'accessURL'
  >,
  recordId?: string
): string => {
  const access = new URL(catalogDataset.accessURL);
  const accessPath = `${access.pathname.replace(/^\//, '')}${access.search}`;

  const values: Record<string, string> = {
    datasetId: encodeURIComponent(catalogDataset.id),
    collectionId: encodeURIComponent(catalogDataset.collectionId),
    accessURL: encodeURIComponent(catalogDataset.accessURL),
    accessPath,
    recordId: recordId == null ? '' : encodeURIComponent(recordId),
  };

  return template.replace(
    /\{(\w+)\}/g,
    (placeholder, name: string) => values[name] ?? placeholder
  );
};
