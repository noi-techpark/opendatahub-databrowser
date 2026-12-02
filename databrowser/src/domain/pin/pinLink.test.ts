// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  type ChartPayload,
  type TableViewPayload,
  MAX_PAYLOAD_CHARS,
  chartPinLink,
  encodePayload,
  tableViewPinLink,
  withoutTrailingSlash,
} from './pinLink';
import contract from './pin-links.contract.json';

const consoleUrl = 'https://console.opendatahub.com';

// A pin link's parameters, in its fragment
const pinParams = (link: string) => new URLSearchParams(new URL(link).hash.slice(1));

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
    expect(parsed.search).toBe('');
    const params = pinParams(link!);
    expect(params.get('v')).toBe('1');
    expect(params.get('tool')).toBe('databrowser');
    expect(params.get('kind')).toBe('table-view');
    expect(decodePayload(params.get('payload')!)).toEqual({
      label: 'Hotels',
      url,
    });
  });

  it('accepts a console URL with a trailing slash', () => {
    const link = tableViewPinLink(`${consoleUrl}/`, { label: 'a', url });
    expect(link!.startsWith(`${consoleUrl}/pin#`)).toBe(true);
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
      pinParams(fits!).get('payload')!.length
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

describe('chartPinLink', () => {
  const series = {
    distribution: 'parking-stations.sbb.timeseries',
    stationType: 'ParkingStation',
    station: '105',
    dataType: 'occupied',
    period: 300,
  };

  it('builds the contract with the kind chart', () => {
    const payload = {
      title: 'Occupancy – Südtirol',
      range: {
        from: '2026-11-25T12:00:00.000Z',
        to: '2026-11-26T12:00:00.000Z',
      },
      series: [series],
    };
    const link = chartPinLink(consoleUrl, payload)!;
    expect(new URL(link).origin + new URL(link).pathname).toBe(
      `${consoleUrl}/pin`
    );
    const params = pinParams(link);
    expect(params.get('v')).toBe('1');
    expect(params.get('tool')).toBe('databrowser');
    expect(params.get('kind')).toBe('chart');
    expect(decodePayload(params.get('payload')!)).toEqual(payload);
  });

  // Bicibox stations of one distribution, as the charts page pins them
  const bicibox = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      distribution: 'bike-parking.sta.timeseries',
      stationType: 'BikeParking',
      station: String(1900 + i),
      dataType: 'free',
      period: 600,
    }));

  it.each([30, 100, 300])('pins a chart of %i series', (count) => {
    expect(
      chartPinLink(consoleUrl, {
        range: { preset: '3d' },
        series: bicibox(count),
      })
    ).toBeDefined();
  });

  it('refuses a payload above the limit', () => {
    expect(
      chartPinLink(consoleUrl, {
        range: { preset: '3d' },
        series: bicibox(500),
      })
    ).toBeUndefined();
  });
});

describe('the contract of @opendatahub/pin', () => {
  it('has the version and the limit of the package', () => {
    expect(contract.version).toBe('1');
    expect(MAX_PAYLOAD_CHARS).toBe(contract.maxPayloadChars);
  });

  it.each(contract.links.map((entry) => [entry.kind, entry] as const))(
    'builds the %s link the package builds',
    (_kind, entry) => {
      const link =
        entry.kind === 'chart'
          ? chartPinLink(contract.consoleUrl, entry.payload as ChartPayload)
          : tableViewPinLink(
              contract.consoleUrl,
              entry.payload as TableViewPayload
            );
      expect(link).toBe(entry.link);
    }
  );
});
