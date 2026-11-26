// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  MAX_PAYLOAD_CHARS,
  encodePayload,
  tableViewPinLink,
  withoutTrailingSlash,
} from './pinLink';

const consoleUrl = 'https://console.opendatahub.com';

// The console's decoder: base64url, UTF-8, JSON
const decodePayload = (encoded: string): unknown => {
  expect(encoded).toMatch(/^[A-Za-z0-9_-]*$/);
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
};

describe('encodePayload', () => {
  it('encodes UTF-8 JSON as base64url without padding', () => {
    const payload = { label: 'Hotels in Südtirol: più ??>>', url: 'https://x' };
    const encoded = encodePayload(payload);
    expect(encoded).not.toMatch(/[+/=]/);
    expect(decodePayload(encoded)).toEqual(payload);
  });

  it('matches a known encoding of the contract', () => {
    expect(encodePayload({ label: 'a', url: 'b' })).toBe(
      'eyJsYWJlbCI6ImEiLCJ1cmwiOiJiIn0'
    );
  });
});

describe('tableViewPinLink', () => {
  const url =
    'https://databrowser.opendatahub.com/dataset/table/tourism/Accommodation?rawfilter=eq(Active,true)&rawsort=Shortname&searchfilter=hotel&language=de&pagenumber=2&pagesize=50#top';

  it('builds the contract: version, tool, kind and the payload', () => {
    const link = tableViewPinLink(consoleUrl, { label: 'Hotels', url });
    const parsed = new URL(link!);
    expect(parsed.origin + parsed.pathname).toBe(`${consoleUrl}/pin`);
    expect(parsed.searchParams.get('v')).toBe('1');
    expect(parsed.searchParams.get('tool')).toBe('databrowser');
    expect(parsed.searchParams.get('kind')).toBe('table-view');
    expect(decodePayload(parsed.searchParams.get('payload')!)).toEqual({
      label: 'Hotels',
      url,
    });
  });

  it('accepts a console URL with a trailing slash', () => {
    const link = tableViewPinLink(`${consoleUrl}/`, { label: 'a', url });
    expect(link!.startsWith(`${consoleUrl}/pin?`)).toBe(true);
  });

  it('keeps a payload at the limit and refuses one above it', () => {
    const overhead = encodePayload({ label: '', url: '' }).length;
    // Three JSON bytes encode to four characters
    const room = Math.floor(((MAX_PAYLOAD_CHARS - overhead) * 3) / 4);
    const fits = tableViewPinLink(consoleUrl, {
      label: 'x',
      url: 'a'.repeat(room - 1),
    });
    expect(fits).toBeDefined();
    expect(
      new URL(fits!).searchParams.get('payload')!.length
    ).toBeLessThanOrEqual(MAX_PAYLOAD_CHARS);

    expect(
      tableViewPinLink(consoleUrl, { label: 'x', url: 'a'.repeat(room + 8) })
    ).toBeUndefined();
  });
});

describe('withoutTrailingSlash', () => {
  it.each([
    ['/catalog/distributions/a.b/', '/catalog/distributions/a.b'],
    ['/catalog/distributions/a.b', '/catalog/distributions/a.b'],
    [
      '/catalog/distributions/a.b/?pagenumber=2',
      '/catalog/distributions/a.b?pagenumber=2',
    ],
    ['/catalog/distributions/a.b/#top', '/catalog/distributions/a.b#top'],
    [
      '/catalog/distributions/a.b?rawfilter=eq(X,a/)#t/',
      '/catalog/distributions/a.b?rawfilter=eq(X,a/)#t/',
    ],
  ])('%s -> %s', (href, expected) => {
    expect(withoutTrailingSlash(href)).toBe(expected);
  });
});
