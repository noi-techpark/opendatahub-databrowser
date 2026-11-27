// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { ColumnType } from './api/types';
import { draftFilter, isApplied, operatorsFor } from './operators';

const column = (type: ColumnType) => ({ name: 'c', type, filterable: true });
const named = { nameFields: ['c'] };
const unnamed = { nameFields: [] };

describe('the operators of a column', () => {
  it.each<[ColumnType, string[]]>([
    ['time', ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'isnull', 'isnotnull']],
    ['string', ['eq', 'neq', 'isnull', 'isnotnull']],
    ['enum', ['eq', 'neq', 'isnull', 'isnotnull']],
    ['refs', ['has']],
  ])('of type %s are %j', (type, operators) => {
    expect(operatorsFor(column(type), unnamed)).toEqual(operators);
  });

  it('take contains only on a name field', () => {
    expect(operatorsFor(column('string'), named)).toEqual([
      'like',
      'eq',
      'neq',
      'isnull',
      'isnotnull',
    ]);
  });
});

describe('a filter', () => {
  it('starts from the first operator of its column, without a value', () => {
    expect(draftFilter(column('string'), named)).toEqual({
      column: 'c',
      operator: 'like',
      value: '',
    });
  });

  it('is sent once it has a value, or needs none', () => {
    expect(isApplied({ column: 'c', operator: 'eq', value: '' })).toBe(false);
    expect(isApplied({ column: 'c', operator: 'eq', value: '0' })).toBe(true);
    expect(isApplied({ column: 'c', operator: 'isnull', value: '' })).toBe(
      true
    );
  });
});
