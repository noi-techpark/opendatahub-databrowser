// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { fixedWhereMatcher } from './fixedWhere';

const matches = (where: string, row: Record<string, string | boolean>) =>
  fixedWhereMatcher(where)?.(row);

describe('fixedWhereMatcher', () => {
  it.each([
    ['sorigin.eq.SBB', { sorigin: 'SBB' }, true],
    ['sorigin.eq.SBB', { sorigin: 'sbb' }, false],
    [
      'sorigin.eq."Municipality Merano"',
      { sorigin: 'Municipality Merano' },
      true,
    ],
    ['sorigin.in.(DRIWE,DRIWE-OCPI)', { sorigin: 'DRIWE-OCPI' }, true],
    [
      'sorigin.in.(FAMAS,"Municipality Bolzano")',
      { sorigin: 'Municipality Bolzano' },
      true,
    ],
    [
      'sorigin.in.(FAMAS,"Municipality Bolzano")',
      { sorigin: 'Municipality' },
      false,
    ],
    [
      'and(sorigin.eq.A22,sactive.eq.true)',
      { sorigin: 'A22', sactive: true },
      true,
    ],
    [
      'and(sorigin.eq.A22,sactive.eq.true)',
      { sorigin: 'A22', sactive: false },
      false,
    ],
    ['or(sorigin.eq.A,sorigin.eq.B)', { sorigin: 'B' }, true],
    ['sorigin.neq.A', { sorigin: 'B' }, true],
    ['sorigin.eq."say \\"hi\\""', { sorigin: 'say "hi"' }, true],
  ])('%s on %o is %s', (where, row, expected) => {
    expect(matches(where, row)).toBe(expected);
  });

  it('never matches a row without the field', () => {
    expect(matches('sorigin.eq.SBB', { stype: 'ParkingStation' })).toBe(false);
    expect(matches('sorigin.neq.SBB', {})).toBe(false);
  });

  it.each([
    'sorigin.ire.SBB',
    'sorigin.eq.SBB)',
    'and(sorigin.eq.A',
    '',
    'sorigin',
  ])('cannot read %s', (where) => {
    expect(fixedWhereMatcher(where)).toBeUndefined();
  });
});
