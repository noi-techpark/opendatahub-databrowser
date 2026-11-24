// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { computeAccessLocation } from './accessLocation';

describe('computeAccessLocation', () => {
  it('splits path and fixed query of a content distribution', () => {
    expect(
      computeAccessLocation(
        'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?tagfilter=museums',
        'https://tourism.api.opendatahub.com'
      )
    ).toEqual({
      pathSegments: ['v1', 'ODHActivityPoi'],
      query: { tagfilter: 'museums' },
    });
  });

  it('decodes encoded query values', () => {
    expect(
      computeAccessLocation(
        'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?rawfilter=in(TagIds.%5B%5D,%27lifts%27)&tagfilter=culture%20and%20sights'
      ).query
    ).toEqual({
      rawfilter: "in(TagIds.[],'lifts')",
      tagfilter: 'culture and sights',
    });
  });

  it('keeps the wildcard segment of a timeseries distribution', () => {
    expect(
      computeAccessLocation(
        'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/*/latest',
        'https://mobility.api.opendatahub.com'
      )
    ).toEqual({
      pathSegments: ['v2', 'flat', 'ParkingStation', '*', 'latest'],
      query: {},
    });
  });

  it('collects repeated query keys', () => {
    expect(
      computeAccessLocation('https://example.org/v1/X?a=1&a=2').query
    ).toEqual({ a: ['1', '2'] });
  });

  it('strips a path prefix of the endpoint', () => {
    expect(
      computeAccessLocation(
        'https://example.org/api/v1/Thing',
        'https://example.org/api/'
      ).pathSegments
    ).toEqual(['v1', 'Thing']);
  });

  it('rejects an access URL served by another host', () => {
    expect(() =>
      computeAccessLocation(
        'https://example.org/v1/Thing',
        'https://other.example.org'
      )
    ).toThrow();
  });

  it('rejects an access URL outside the endpoint path', () => {
    expect(() =>
      computeAccessLocation(
        'https://example.org/other/v1/Thing',
        'https://example.org/api'
      )
    ).toThrow();
  });
});
