// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

/** A text as a quoted value of the timeseries API's `where` language. */
export const quote = (value: string) =>
  `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

// ire takes a regular expression, the search text is not one
const escapeRegExp = (text: string) =>
  text.replace(/[\\^$.|?*+()[\]{}]/g, '\\$&');

/** A field equal to a text. */
export const equals = (field: string, value: string): string =>
  `${field}.eq.${quote(value)}`;

/** Case-insensitive text found in any of the fields. */
export const matchText = (fields: readonly string[], text: string): string => {
  const pattern = quote(escapeRegExp(text.trim()));
  const clauses = fields.map((field) => `${field}.ire.${pattern}`);
  return clauses.length === 1 ? clauses[0] : `or(${clauses.join(',')})`;
};

// and() of the clauses that are set, a single one bare
export const andWhere = (
  ...clauses: (string | undefined)[]
): string | undefined => {
  const set = clauses.filter((c): c is string => c != null && c !== '');
  if (set.length === 0) return undefined;
  return set.length === 1 ? set[0] : `and(${set.join(',')})`;
};
