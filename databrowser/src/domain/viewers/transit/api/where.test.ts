// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { readCondition, writeCondition, writeWhere } from './where';

describe('a condition of where', () => {
  // The cases of the service's TestQuoteReadsBack
  it.each([
    '',
    'x',
    'null',
    '"null"',
    'a,b',
    '(x)',
    "it's",
    'say "hi"',
    'C:\\path',
    '\\',
    '1.T0.1-111',
    'notice~it:apb%7E1',
  ])('reads back the value %j it was written with', (value) => {
    const filter = { column: 'c', operator: 'eq' as const, value };
    expect(readCondition(writeCondition(filter))).toEqual(filter);
  });

  it.each([
    ['1-110-26a-1', 'route_id.eq.1-110-26a-1'],
    ['Bolzano, Piazza Walther', 'route_id.eq."Bolzano, Piazza Walther"'],
    ['null', 'route_id.eq."null"'],
    ['a\\"b', 'route_id.eq."a\\\\\\"b"'],
  ])('quotes %j only when the grammar needs it', (value, where) => {
    expect(writeCondition({ column: 'route_id', operator: 'eq', value })).toBe(
      where
    );
  });

  it('writes the empty tests without a value', () => {
    expect(
      writeWhere([
        { column: 'stop_code', operator: 'eq.null', value: '' },
        { column: 'stop_desc', operator: 'neq.null', value: '' },
      ])
    ).toBe('stop_code.eq.null,stop_desc.neq.null');
    expect(readCondition('stop_code.neq.null')).toEqual({
      column: 'stop_code',
      operator: 'neq.null',
      value: '',
    });
  });

  it('keeps the escapes of a has value inside the quotes', () => {
    const value = 'notice~it:apb:Notice:a%7Eb,c';
    expect(writeCondition({ column: 'refs', operator: 'has', value })).toBe(
      'refs.has."notice~it:apb:Notice:a%7Eb,c"'
    );
  });

  it.each([
    'a.eq.1,b.eq.2',
    'a.in.(1,2)',
    'a.eq."x',
    'a.eq."x"y',
    "a.eq.it's",
    'a.gte.1',
    'a.eq',
    'a.like.null',
    'A.eq.1',
  ])('is not read from %j', (where) => {
    expect(readCondition(where)).toBeUndefined();
  });
});
