// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { computeRouteDistributionId } from './routeDistribution';
import { CatalogPage } from './routeNames';

describe('computeRouteDistributionId', () => {
  it('reads the id of a catalog route from its parameters', () => {
    expect(
      computeRouteDistributionId({
        name: CatalogPage.TABLE,
        params: { distributionId: 'museums.pois' },
        query: { distributionId: 'other' },
      })
    ).toBe('museums.pois');
    expect(
      computeRouteDistributionId({
        name: CatalogPage.RECORD,
        params: { distributionId: 'museums.pois', recordId: 'abc' },
        query: {},
      })
    ).toBe('museums.pois');
  });

  it('reads the id of a path route from its query', () => {
    expect(
      computeRouteDistributionId({
        name: 'DatasetEditPage',
        params: {},
        query: { distributionId: 'museums.pois' },
      })
    ).toBe('museums.pois');
  });

  it('knows no distribution for a legacy route without one', () => {
    expect(
      computeRouteDistributionId({
        name: 'DatasetTablePage',
        params: {},
        query: {},
      })
    ).toBeUndefined();
  });
});
