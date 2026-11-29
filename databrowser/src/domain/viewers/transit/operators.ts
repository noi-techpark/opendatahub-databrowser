// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  emptyTests,
  takesNoValue,
  type ColumnDescriptor,
  type Filter,
  type FilterOperator,
  type TypeDescriptor,
} from './api/types';

// The operators the service takes on a column of each type: comparisons on
// ordered values, `like` on the name fields, which have a trigram index,
// `has` on the reference list of an untyped NeTEx node
export const operatorsFor = (
  column: ColumnDescriptor,
  type: Pick<TypeDescriptor, 'nameFields'>
): FilterOperator[] => {
  switch (column.type) {
    case 'refs':
      return ['has'];
    case 'integer':
    case 'number':
    case 'time':
    case 'date':
    case 'datetime':
    case 'latitude':
    case 'longitude':
      return ['eq', 'neq', 'gt', 'gteq', 'lt', 'lteq', ...emptyTests];
    default:
      return type.nameFields.includes(column.name)
        ? ['like', 'eq', 'neq', ...emptyTests]
        : ['eq', 'neq', ...emptyTests];
  }
};

// The message of each operator's label; a message key cannot hold the dot of
// an empty test
const labels: Record<FilterOperator, string> = {
  eq: 'eq',
  neq: 'neq',
  gt: 'gt',
  gteq: 'gteq',
  lt: 'lt',
  lteq: 'lteq',
  like: 'like',
  'eq.null': 'eqNull',
  'neq.null': 'neqNull',
  has: 'has',
};

export const operatorLabel = (operator: FilterOperator) =>
  `viewers.transit.operators.${labels[operator]}`;

// A filter in the URL whose value was cleared in the Filters panel stays there
// but is not sent
export const isApplied = (filter: Filter) =>
  filter.value !== '' || takesNoValue(filter.operator);

// A filter as added from a column, before its value is written
export const draftFilter = (
  column: ColumnDescriptor,
  type: Pick<TypeDescriptor, 'nameFields'>
): Filter => ({
  column: column.name,
  operator: operatorsFor(column, type)[0],
  value: '',
});
