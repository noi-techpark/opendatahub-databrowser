// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computeAccessLocation } from './accessLocation';
import { adapterForDomain } from './adapters';
import type { CatalogDatasetSummary } from './types';

type RouteQuery = Record<string, string | null | (string | null)[]>;

const QUOTED_LITERAL = /('(?:[^'\\]|\\.)*')/;

/**
 * Whitespace-insensitive form of a filter expression: blanks around `(`, `)`
 * and `,` and runs of blanks vanish, a quoted literal is kept byte for byte.
 * An expression with an unbalanced quote is left alone, so two broken
 * expressions are never equated.
 */
export const normalizeFilter = (expression: string): string => {
  const parts = expression.trim().split(QUOTED_LITERAL);
  const outside = parts.filter((_, index) => index % 2 === 0);
  if (outside.some((part) => part.includes("'"))) {
    return expression.trim();
  }
  return parts
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part.replace(/\s*([(),])\s*/g, '$1').replace(/\s+/g, ' ')
    )
    .join('')
    .trim();
};

const valuesOf = (
  value: string | null | (string | null)[] | undefined
): string[] =>
  (Array.isArray(value) ? value : [value]).filter(
    (item): item is string => item != null
  );

const filterValuesOf = (
  value: string | null | (string | null)[] | undefined
): string[] => [
  ...new Set(
    valuesOf(value)
      .filter((item) => item !== '')
      .map(normalizeFilter)
  ),
];

/**
 * Whether the route holds exactly the fixed value. With `filter` the values
 * are filter expressions: they are compared whitespace-insensitively and a
 * value repeated with the same meaning counts once.
 */
export const sameQueryValue = (
  routeValue: string | null | (string | null)[] | undefined,
  fixedValue: string | string[],
  filter = false
): boolean => {
  const fixedValues = (Array.isArray(fixedValue) ? fixedValue : [fixedValue])
    .slice()
    .sort();
  if (filter) {
    const routeValues = filterValuesOf(routeValue);
    return (
      routeValues.length === fixedValues.length &&
      routeValues.every(
        (value, index) => value === normalizeFilter(fixedValues[index])
      )
    );
  }
  const routeValues = valuesOf(routeValue).sort();
  return (
    routeValues.length === fixedValues.length &&
    routeValues.every((value, index) => value === fixedValues[index])
  );
};

/** Every dataset a legacy route equally matches; see findCatalogDatasetForRoute. */
export const findCatalogDatasetsForRoute = (
  catalogDatasets: CatalogDatasetSummary[],
  domain: string | undefined,
  pathSegments: string[],
  routeQuery: RouteQuery,
  rejectTies = false
): CatalogDatasetSummary[] => {
  const adapter = adapterForDomain(domain);
  if (adapter == null) {
    return [];
  }

  const routePath = pathSegments.join('/');

  const onPath = catalogDatasets
    .filter(
      (catalogDataset) => catalogDataset.standard.name === adapter.standard
    )
    .map((catalogDataset) => ({
      catalogDataset,
      access: computeAccessLocation(catalogDataset.accessURL),
    }))
    .filter(({ access }) => access.pathSegments.join('/') === routePath);

  // A parameter fixed with repeated values cannot be combined
  const filterKeys = adapter.combinableParameters.filter((key) =>
    onPath.every(({ access }) => !Array.isArray(access.query[key]))
  );
  const fixedKeys = new Set(
    onPath.flatMap(({ access }) => Object.keys(access.query))
  );

  const canonicalKey = new Map(
    [...fixedKeys, ...adapter.combinableParameters].map((key) => [
      key.toLowerCase(),
      key,
    ])
  );
  const spelledOtherwise = Object.keys(routeQuery).some((key) => {
    const canonical = canonicalKey.get(key.toLowerCase());
    return canonical != null && canonical !== key;
  });
  const repeatedFilter = filterKeys.some(
    (key) => filterValuesOf(routeQuery[key]).length > 1
  );
  if (spelledOtherwise || repeatedFilter) {
    return [];
  }

  const candidates = onPath.flatMap(({ catalogDataset, access }) => {
    const fixed = Object.entries(access.query);
    const fixedInRoute = fixed.every(([key, value]) =>
      sameQueryValue(routeQuery[key], value, filterKeys.includes(key))
    );
    return fixedInRoute ? [{ catalogDataset, specificity: fixed.length }] : [];
  });

  const best = Math.max(0, ...candidates.map(({ specificity }) => specificity));
  const winners = candidates.filter(({ specificity }) => specificity === best);
  if (rejectTies && winners.length > 1) return [];
  return winners
    .map(({ catalogDataset }) => catalogDataset)
    .filter((winner) => {
      const winnerFixed = computeAccessLocation(winner.accessURL).query;
      const changesFixedKey = [...fixedKeys].some((key) => {
        if (winnerFixed[key] != null) {
          return false;
        }
        if (!filterKeys.includes(key)) {
          return routeQuery[key] != null;
        }
        const requested = filterValuesOf(routeQuery[key]);
        return onPath.some(({ access }) => {
          const fixed = access.query[key];
          return (
            typeof fixed === 'string' &&
            requested.includes(normalizeFilter(fixed))
          );
        });
      });
      return !changesFixedKey;
    });
};

/**
 * Find the dataset a legacy path route (`/dataset/table/:domain/...`)
 * shows.
 *
 * A dataset matches when its `accessURL` path equals the route path and
 * every pair of its fixed query is part of the route query. The dataset
 * with the most fixed pairs wins. Two equally specific candidates are
 * ambiguous and match nothing: the route is never guessed.
 *
 * A parameter another dataset of the same path fixes, and the winner
 * does not, selects other records when the route sets it, and matches nothing.
 * The one exception is a filter-expression parameter of the API family (the
 * adapter's `combinableParameters`): there the route's value is an extra
 * condition of the user, kept in the route query and combined with the fixed
 * one at request time. It blocks the winner only when it is exactly another
 * dataset's fixed expression, because then the route asks for that
 * dataset. Expressions are never parsed, so a filter that merely
 * contains a fixed expression is the user's filter. The upstream call stays
 * the one the legacy route made, since a user value is only kept where the
 * winner fixes nothing.
 *
 * A route is also left alone when it spells a parameter the datasets fix
 * or combine in another letter case (the API reads it, the catalog would
 * not), or repeats a filter parameter with different values (only the first
 * would be applied).
 */
export const findCatalogDatasetForRoute = (
  catalogDatasets: CatalogDatasetSummary[],
  domain: string | undefined,
  pathSegments: string[],
  routeQuery: RouteQuery
): CatalogDatasetSummary | undefined => {
  const winners = findCatalogDatasetsForRoute(
    catalogDatasets,
    domain,
    pathSegments,
    routeQuery,
    true
  );
  return winners.length === 1 ? winners[0] : undefined;
};

// The fixed query belongs to the dataset, the catalog route does not
// repeat it
export const withoutFixedQuery = <Q extends RouteQuery>(
  query: Q,
  accessURL?: string,
  filterKeys: readonly string[] = []
): Q => {
  if (accessURL == null) {
    return query;
  }
  const rest = { ...query };
  for (const [key, value] of Object.entries(
    computeAccessLocation(accessURL).query
  )) {
    if (
      sameQueryValue(
        rest[key],
        value,
        filterKeys.includes(key) && !Array.isArray(value)
      )
    ) {
      delete rest[key];
    }
  }
  return rest;
};
