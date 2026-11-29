// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Conditions of the service's `where`, the grammar of the Open Data Hub
// timeseries API: `column.operator.value`, joined by commas. Quoting follows
// the service's own (internal/query/where.go), so a value reads back on the
// service as the text it was written from.

import {
  isFilterOperator,
  takesNoValue,
  type Filter,
  type FilterOperator,
} from './types';

const mustQuote = /[,()'"\\]/;

// The text as it is when it can be, else in double quotes with `"` and `\`
// escaped; the bare `null` is the empty value, so the text null is quoted
export const quote = (text: string) =>
  text !== 'null' && !mustQuote.test(text)
    ? text
    : `"${text.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

export const writeCondition = (filter: Filter) =>
  takesNoValue(filter.operator)
    ? `${filter.column}.${filter.operator}`
    : `${filter.column}.${filter.operator}.${quote(filter.value)}`;

export const writeWhere = (filters: Filter[]) =>
  filters.map(writeCondition).join(',');

// A value of one condition up to the end of the text, or undefined when the
// grammar does not read it so (a list, a second condition, a stray quote)
const readValue = (text: string): string | undefined => {
  const quoted = text.startsWith('"');
  let out = '';
  for (let i = quoted ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\') {
      if (i + 1 === text.length) return undefined;
      out += text[++i];
    } else if (quoted && c === '"') {
      return i + 1 === text.length ? out : undefined;
    } else if (!quoted && ',()\'"'.includes(c)) {
      return undefined;
    } else {
      out += c;
    }
  }
  return quoted ? undefined : out;
};

// A column name, `_row` the line of a file without a key
export const columnName = /^[a-z_][a-z0-9_]{0,63}$/;

// `column.operator.rest`, the rest as written; a value may hold dots
export const splitCondition = (text: string) => {
  const [column, operator, ...rest] = text.split('.');
  return columnName.test(column) && operator != null
    ? { column, operator, rest: rest.length === 0 ? undefined : rest.join('.') }
    : undefined;
};

const emptyTestOf: Partial<Record<string, FilterOperator>> = {
  eq: 'eq.null',
  neq: 'neq.null',
};

// One condition in the grammar, as the service writes it in a referrer
export const readCondition = (text: string): Filter | undefined => {
  const parts = splitCondition(text);
  if (parts == null || parts.rest == null) return undefined;
  const { column, operator, rest } = parts;
  if (rest === 'null') {
    const test = emptyTestOf[operator];
    return test == null ? undefined : { column, operator: test, value: '' };
  }
  const value = readValue(rest);
  return isFilterOperator(operator) && !takesNoValue(operator) && value != null
    ? { column, operator, value }
    : undefined;
};
