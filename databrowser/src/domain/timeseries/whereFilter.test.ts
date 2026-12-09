// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { andWhere, equals, matchText } from './whereFilter';

describe('matchText and equals', () => {
  it('writes one field bare and several in or(), the text escaped', () => {
    // The regular expression is escaped, then the quoted value's backslashes
    expect(matchText(['sname'], 'a.b')).toBe(String.raw`sname.ire."a\\.b"`);
    expect(matchText(['sname', 'scode'], '^105')).toBe(
      String.raw`or(sname.ire."\\^105",scode.ire."\\^105")`
    );
    expect(equals('scode', 'say "x"')).toBe(String.raw`scode.eq."say \"x\""`);
  });
});

describe('andWhere', () => {
  it('and-s the clauses that are set, a single one bare', () => {
    expect(andWhere('a.eq.1', undefined, 'b.eq.2')).toBe('and(a.eq.1,b.eq.2)');
    expect(andWhere(undefined, 'a.eq.1', '')).toBe('a.eq.1');
    expect(andWhere()).toBeUndefined();
  });
});
