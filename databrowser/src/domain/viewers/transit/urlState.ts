// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  defineUrlSchema,
  flag,
  int,
  list,
  text,
  type Codec,
} from 'opendatahub-vue-design/url-state';
import { useUrlState } from 'opendatahub-vue-design/url-state/vue';
import { useRouter } from 'vue-router';
import {
  isFilterOperator,
  takesNoValue,
  type Filter,
  type FilterOperator,
} from './api/types';
import {
  columnName,
  readCondition,
  splitCondition,
  writeCondition,
} from './api/where';

const typeName = /^[a-z][a-z0-9_]{0,62}$/;

// The operators of the service's former `filter`, in links made before `where`
const formerOperators: Partial<Record<string, FilterOperator>> = {
  gte: 'gteq',
  lte: 'lteq',
  isnull: 'eq.null',
  isnotnull: 'neq.null',
};

// A filter of a link made before `where`, its value the text as it is
const formerFilter = (text: string): Filter | undefined => {
  const parts = splitCondition(text);
  if (parts == null) return undefined;
  const { column, operator, rest = '' } = parts;
  const renamed =
    formerOperators[operator] ??
    (isFilterOperator(operator) ? operator : undefined);
  return renamed == null
    ? undefined
    : { column, operator: renamed, value: takesNoValue(renamed) ? '' : rest };
};

// A link's filter is one condition of `where`. One the grammar does not read,
// or with a former operator, is read as `filter` took it, so links made
// before `where` keep opening; a former value of exactly `null` or holding a
// backslash or wrapped in `"` is the one that now reads differently
export const decodeFilter = (text: string): Filter | undefined =>
  readCondition(text) ?? formerFilter(text);

// A filter as the service takes it in `where`; one without a value is a
// filter still being written in the Filters panel
const filter: Codec<Filter | undefined> = {
  default: undefined,
  history: 'push',
  parse: ([value]) => decodeFilter(value),
  format: (value) => (value == null ? [] : [writeCondition(value)]),
};

export const defaultPageSize = 25;

// The keys of a distribution page:
//   tab     the entity type shown; the first present type when absent
//   q       name search across every type
//   f       filters of the tab, repeated, each one condition of `where`,
//           `column.operator.value` with the value quoted as `where` quotes it
//   sort    a filterable column, `-column` descending
//   cursor  the keyset cursor of the page shown; p its number, for the footer
//   size    entities per page
export const transitListSchema = defineUrlSchema({
  tab: text({ maxLength: 63, pattern: typeName, history: 'push' }),
  q: text({ maxLength: 100, history: 'push' }),
  f: list(filter, { style: 'repeat', max: 20, history: 'push' }),
  sort: text({
    maxLength: 65,
    pattern: new RegExp(`^-?${columnName.source.slice(1)}`),
    history: 'push',
  }),
  cursor: text({ maxLength: 4096, history: 'push' }),
  p: int({ min: 1, default: 1, history: 'push' }),
  size: int({ min: 1, max: 200, default: defaultPageSize, history: 'push' }),
});

// The keys of an entity page; its category is the hash, as in a content
// detail:
//   raw   1 shows the answer of the service
//   date  the service day of the departures lens, YYYY-MM-DD
//   refpages  the pages of a node's references shown
export const transitRecordSchema = defineUrlSchema({
  raw: flag({ history: 'push' }),
  date: text({ pattern: /^\d{4}-\d{2}-\d{2}$/, history: 'push' }),
  refpages: int({ min: 1, max: 100, default: 1, history: 'push' }),
});

export const useTransitListUrl = () =>
  useUrlState(transitListSchema, { router: useRouter() });

export const useTransitRecordUrl = () =>
  useUrlState(transitRecordSchema, { router: useRouter() });

export type TransitRecordUrl = ReturnType<typeof useTransitRecordUrl>;

export type TransitListState = ReturnType<
  typeof useTransitListUrl
>['state']['value'];

// A record id on the route: the entity type, then its key
export const recordIdOf = (type: string, id: string) => `${type}:${id}`;

export const parseRecordId = (recordId: string) => {
  const cut = recordId.indexOf(':');
  const type = recordId.slice(0, cut);
  return cut < 0 || !typeName.test(type)
    ? undefined
    : { type, id: recordId.slice(cut + 1) };
};
