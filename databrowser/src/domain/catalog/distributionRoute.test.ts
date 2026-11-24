// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  UnsupportedStandardError,
  computeDistributionTarget,
} from './distributionRoute';

const museums = {
  id: 'museums.pois',
  standard: {
    name: 'opendatahub-content',
    version: 'v1',
    entity: 'ODHActivityPoi',
  },
  accessURL:
    'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?tagfilter=museums',
};

const latest = {
  id: 'parking-stations.latest',
  standard: {
    name: 'opendatahub-timeseries',
    version: 'v2',
    entity: 'ParkingStation',
  },
  accessURL:
    'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/*/latest',
};

describe('computeDistributionTarget', () => {
  it('picks the API family by standard and takes path and fixed query from the access URL', () => {
    expect(
      computeDistributionTarget(museums, 'https://tourism.api.opendatahub.com')
    ).toEqual({
      distributionId: 'museums.pois',
      domain: 'tourism',
      pathSegments: ['v1', 'ODHActivityPoi'],
      query: { tagfilter: 'museums' },
    });
  });

  it('keeps the whole path of a latest distribution', () => {
    expect(computeDistributionTarget(latest)).toMatchObject({
      domain: 'mobility',
      pathSegments: ['v2', 'flat', 'ParkingStation', '*', 'latest'],
      query: {},
    });
  });

  it('refuses a standard without an adapter', () => {
    expect(() =>
      computeDistributionTarget({ ...museums, standard: { name: 'gtfs' } })
    ).toThrow(UnsupportedStandardError);
  });
});
