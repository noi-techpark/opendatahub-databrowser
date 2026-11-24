// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  formatRecord,
  parseCenter,
  parseLanguage,
  parseBoolean,
  parseList,
  parseNumber,
  parseRecord,
  parseZoom,
  trimUrl,
} from './options';

describe('attribute parsing', () => {
  it('parses lists from comma strings and arrays', () => {
    expect(parseList(' a, b ,,c')).toEqual(['a', 'b', 'c']);
    expect(parseList(['a', ' b '])).toEqual(['a', 'b']);
    expect(parseList(undefined)).toEqual([]);
  });

  it('falls back to defaults for unknown enums', () => {
    expect(parseLanguage('DE')).toBe('de');
    expect(parseLanguage('fr')).toBe('fr');
    expect(parseLanguage('xx')).toBe('en');
  });

  it('parses centre as lng,lat and rejects bad values', () => {
    expect(parseCenter('11.35, 46.5')).toEqual([11.35, 46.5]);
    expect(parseCenter([11, 46])).toEqual([11, 46]);
    expect(parseCenter('11')).toBeUndefined();
    expect(parseCenter('a,b')).toBeUndefined();
    expect(parseCenter('200,10')).toBeUndefined();
    expect(parseCenter('10,100')).toBeUndefined();
  });

  it('parses zoom and numbers', () => {
    expect(parseZoom('7.5')).toBe(7.5);
    expect(parseZoom('')).toBeUndefined();
    expect(parseZoom('30')).toBeUndefined();
    expect(parseNumber('4')).toBe(4);
    expect(parseNumber('x')).toBeUndefined();
  });

  it('splits a record at the first slash', () => {
    expect(parseRecord('parking-stations.inventory/me:parkhuber')).toEqual({
      distributionId: 'parking-stations.inventory',
      recordId: 'me:parkhuber',
    });
    expect(parseRecord('a.b/x/y')).toEqual({
      distributionId: 'a.b',
      recordId: 'x/y',
    });
    expect(parseRecord('nodistribution')).toBeUndefined();
    expect(parseRecord('a.b/')).toBeUndefined();
    expect(parseRecord('/x')).toBeUndefined();
    expect(formatRecord(parseRecord('a.b/x/y'))).toBe('a.b/x/y');
    expect(formatRecord(undefined)).toBeUndefined();
  });

  it('trims trailing slashes of URLs', () => {
    expect(trimUrl(' https://x.test/v1// ')).toBe('https://x.test/v1');
  });
});

describe('parseBoolean', () => {
  it('keeps the fallback when the attribute is absent', () => {
    expect(parseBoolean(undefined, true)).toBe(true);
    expect(parseBoolean(null)).toBe(false);
  });

  it('reads bare, true and false', () => {
    expect(parseBoolean('')).toBe(true);
    expect(parseBoolean('true')).toBe(true);
    expect(parseBoolean('false', true)).toBe(false);
  });
});
