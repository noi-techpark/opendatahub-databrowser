// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { ViewDistribution, ViewRegistry, ViewResolution } from './types';

export const distributionKey = (id: string) => `distribution:${id}`;

const standardKey = (
  { standard }: ViewDistribution,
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
 * Pick the authored view of a distribution. The precedence is fixed and every
 * step is an exact string lookup:
 *
 * 1. `distribution:<id>`
 * 2. `name/version/entity[/nature]`
 * 3. `name/version/*` + `/nature`, authored explicitly
 * 4. none, which is an explicit state and never falls back to a guess
 */
export const resolveView = (
  registry: ViewRegistry,
  distribution: ViewDistribution
): ViewResolution => {
  const key = distributionKey(distribution.id);
  const override = registry.distributions[distribution.id];
  if (override != null) {
    return { level: 'distribution', key, config: override };
  }

  const { nature } = distribution;

  const exact = lookup(registry.keys, standardKey(distribution), nature);
  if (exact != null) {
    return { level: 'exact', ...exact };
  }

  const wildcard = lookup(
    registry.wildcards,
    standardKey(distribution, '*'),
    nature
  );
  if (wildcard != null) {
    return { level: 'wildcard', ...wildcard };
  }

  return {
    level: 'none',
    key: [standardKey(distribution), nature].join('/'),
  };
};
