// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { ViewCatalogDataset, ViewRegistry, ViewResolution } from './types';

export const catalogDatasetKey = (id: string) => `dataset:${id}`;

const standardKey = (
  { standard }: ViewCatalogDataset,
  entity: string | undefined = standard.entity
) => [standard.name, standard.version, entity].join('/');

const lookup = (
  entries: ViewRegistry['keys'],
  prefix: string,
  nature: string
): { key: string; config: ViewRegistry['keys'][string] } | undefined => {
  // The registry invariant forbids a key with and without nature, so at most
  // one of the two lookups can hit
  for (const key of [`${prefix}/${nature}`, prefix]) {
    const config = entries[key];
    if (config != null) {
      return { key, config };
    }
  }
  return undefined;
};

/**
 * Pick the authored view of a dataset. The precedence is fixed and every
 * step is an exact string lookup:
 *
 * 1. `dataset:<id>`
 * 2. `name/version/entity[/nature]`
 * 3. `name/version/*` + `/nature`, authored explicitly
 * 4. none, which is an explicit state and never falls back to a guess
 */
export const resolveView = (
  registry: ViewRegistry,
  catalogDataset: ViewCatalogDataset
): ViewResolution => {
  const key = catalogDatasetKey(catalogDataset.id);
  const override = registry.catalogDatasets[catalogDataset.id];
  if (override != null) {
    return { level: 'dataset', key, config: override };
  }

  const { nature } = catalogDataset;

  const exact = lookup(registry.keys, standardKey(catalogDataset), nature);
  if (exact != null) {
    return { level: 'exact', ...exact };
  }

  const wildcard = lookup(
    registry.wildcards,
    standardKey(catalogDataset, '*'),
    nature
  );
  if (wildcard != null) {
    return { level: 'wildcard', ...wildcard };
  }

  return {
    level: 'none',
    key: [standardKey(catalogDataset), nature].join('/'),
  };
};
