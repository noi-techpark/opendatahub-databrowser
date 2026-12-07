// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  UnsupportedCatalogDatasetError,
  computeCatalogDatasetTarget,
} from './catalogDatasetRoute';

const museums = {
  id: 'museums.pois',
  standard: {
    name: 'opendatahub-content',
    version: 'v1',
    entity: 'ODHActivityPoi',
  },
  nature: 'static' as const,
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
  nature: 'realtime' as const,
  accessURL:
    'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/*/latest',
};

describe('computeCatalogDatasetTarget', () => {
  it('picks the API family of the viewer and takes path and fixed query from the access URL', () => {
    expect(
      computeCatalogDatasetTarget(
        museums,
        'https://tourism.api.opendatahub.com'
      )
    ).toEqual({
      catalogDatasetId: 'museums.pois',
      domain: 'tourism',
      pathSegments: ['v1', 'ODHActivityPoi'],
      query: { tagfilter: 'museums' },
    });
  });

  it('keeps the whole path of a latest dataset', () => {
    expect(computeCatalogDatasetTarget(latest)).toMatchObject({
      domain: 'mobility',
      pathSegments: ['v2', 'flat', 'ParkingStation', '*', 'latest'],
      query: {},
    });
  });

  it('refuses a standard without a viewer', () => {
    expect(() =>
      computeCatalogDatasetTarget({
        ...museums,
        standard: { name: 'netex-epip' },
      })
    ).toThrow(
      expect.objectContaining({
        resolution: { kind: 'unsupported-standard', standard: 'netex-epip' },
      })
    );
  });

  it('refuses a nature no viewer of the standard takes yet', () => {
    expect(() =>
      computeCatalogDatasetTarget({ ...latest, nature: 'archive' })
    ).toThrow(UnsupportedCatalogDatasetError);
  });
});
