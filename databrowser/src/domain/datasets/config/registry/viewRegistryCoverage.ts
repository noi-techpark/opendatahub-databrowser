// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { catalogNatures } from '../../../catalog/types';
import { resolveView } from './resolveView';
import { ViewCatalogDataset, ViewRegistry } from './types';

export interface CoverageCatalogDataset extends ViewCatalogDataset {
  lifecycle: string;
}

export interface CoverageProblems {
  // Datasets of a claimed standard that resolve to no view and are not
  // acknowledged as a gap
  uncovered: string[];
  // Acknowledged gaps that are covered now or match no dataset
  staleGaps: string[];
  // Overrides naming a dataset that is not in the catalog
  deadOverrides: string[];
  // Violations of the registry shape
  invariants: string[];
  // Entries that match no catalog dataset, reported as warnings
  deadKeys: string[];
}

const withoutNature = (key: string): string | undefined => {
  const nature = catalogNatures.find((n) => key.endsWith(`/${n}`));
  return nature == null ? undefined : key.slice(0, -(nature.length + 1));
};

const wildcardShape = /^[^/*]+\/[^/*]+\/\*(\/[^/*]+)?$/;

/**
 * `standards` are the ones the databrowser claims to present with these
 * views; every dataset of them needs a view. The viewers declare them.
 */
export const checkRegistryShape = (
  registry: ViewRegistry,
  standards: readonly string[]
): string[] => {
  const problems: string[] = [];

  const claimed = new Set(standards);
  const checkStandard = (key: string) => {
    if (!claimed.has(key.split('/')[0])) {
      problems.push(`${key}: names a standard that is not claimed`);
    }
  };

  for (const entries of [registry.keys, registry.wildcards]) {
    for (const key of Object.keys(entries)) {
      checkStandard(key);
      const base = withoutNature(key);
      if (base != null && entries[base] != null) {
        problems.push(`${key}: also exists without nature as ${base}`);
      }
    }
  }

  for (const key of Object.keys(registry.keys)) {
    if (key.includes('*')) {
      problems.push(`${key}: wildcard in an exact key, use wildcards`);
    }
  }

  for (const key of Object.keys(registry.wildcards)) {
    if (!wildcardShape.test(key)) {
      problems.push(`${key}: a wildcard replaces the entity and nothing else`);
    }
  }

  return problems;
};

export const checkRegistryCoverage = (
  registry: ViewRegistry,
  standards: readonly string[],
  acknowledgedGaps: Record<string, string>,
  catalog: CoverageCatalogDataset[]
): CoverageProblems => {
  const claimed = new Set(standards);
  const claimedCatalogDatasets = catalog.filter(
    ({ standard, lifecycle }) =>
      claimed.has(standard.name) && lifecycle !== 'retired'
  );

  const resolutions = claimedCatalogDatasets.map((catalogDataset) => ({
    catalogDataset,
    resolution: resolveView(registry, catalogDataset),
  }));

  const gapKeys = new Set(
    resolutions
      .filter(({ resolution }) => resolution.level === 'none')
      .map(({ resolution }) => resolution.key)
  );

  const uncovered = resolutions
    .filter(
      ({ resolution }) =>
        resolution.level === 'none' && acknowledgedGaps[resolution.key] == null
    )
    .map(
      ({ catalogDataset, resolution }) =>
        `${catalogDataset.id}: ${resolution.key}`
    );

  const staleGaps = Object.keys(acknowledgedGaps).filter(
    (key) => !gapKeys.has(key)
  );

  const catalogIds = new Set(catalog.map(({ id }) => id));
  const deadOverrides = Object.keys(registry.catalogDatasets).filter(
    (id) => !catalogIds.has(id)
  );

  const usedKeys = new Set(resolutions.map(({ resolution }) => resolution.key));
  const deadKeys = [
    ...Object.keys(registry.keys),
    ...Object.keys(registry.wildcards),
  ].filter((key) => !usedKeys.has(key));

  return {
    uncovered,
    staleGaps,
    deadOverrides,
    invariants: checkRegistryShape(registry, standards),
    deadKeys,
  };
};
