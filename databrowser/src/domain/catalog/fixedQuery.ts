// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { AccessQuery } from './accessLocation';

type RequestQuery = Record<string, string | null | (string | null)[]>;

/**
 * A parameter of the user's query that the fixed query also sets, and that
 * the API cannot combine: the fixed value was kept, the user's was dropped.
 */
export interface FixedQueryConflict {
  key: string;
  fixed: string;
  user: string;
}

export interface FixedQueryMerge {
  query: RequestQuery;
  conflicts: FixedQueryConflict[];
}

const text = (
  value: string | null | (string | null)[] | undefined
): string | undefined => {
  const first = Array.isArray(value) ? value[0] : value;
  return first == null || first === '' ? undefined : first;
};

const asText = (value: string | string[]): string =>
  Array.isArray(value) ? value.join(',') : value;

/**
 * Apply the fixed query of a distribution to the query the user added. The
 * fixed query is what selects the distribution's records, so it always holds.
 *
 * A parameter in `combinable` holds a filter expression of the API's own
 * language: a user filter narrows the fixed one with `and(fixed,user)`
 * instead of replacing it. For any other parameter the fixed value wins and
 * a different user value is reported as a conflict.
 */
export const mergeFixedQuery = (
  query: RequestQuery,
  fixed: AccessQuery | undefined,
  combinable: readonly string[] = []
): FixedQueryMerge => {
  const result = { ...query };
  const conflicts: FixedQueryConflict[] = [];

  for (const [key, fixedValue] of Object.entries(fixed ?? {})) {
    const user = text(query[key]);
    const fixedText = asText(fixedValue);
    result[key] = fixedValue;
    if (user == null || user === fixedText) {
      continue;
    }
    if (combinable.includes(key) && !Array.isArray(fixedValue)) {
      result[key] = `and(${fixedText},${user})`;
    } else {
      conflicts.push({ key, fixed: fixedText, user });
    }
  }

  return { query: result, conflicts };
};
