// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { computeRouteCatalogDatasetId } from './routeCatalogDataset';
import { CatalogPage } from './routeNames';

describe('computeRouteCatalogDatasetId', () => {
  it('reads the id of a catalog route from its parameters', () => {
    expect(
      computeRouteCatalogDatasetId({
        name: CatalogPage.TABLE,
        params: { catalogDatasetId: 'museums.pois' },
        query: { catalogDatasetId: 'other' },
      })
    ).toBe('museums.pois');
    expect(
      computeRouteCatalogDatasetId({
        name: CatalogPage.RECORD,
        params: { catalogDatasetId: 'museums.pois', recordId: 'abc' },
        query: {},
      })
    ).toBe('museums.pois');
  });

  it('reads the id of a path route from its query', () => {
    expect(
      computeRouteCatalogDatasetId({
        name: 'DatasetEditPage',
        params: {},
        query: { catalogDatasetId: 'museums.pois' },
      })
    ).toBe('museums.pois');
  });

  it('knows no dataset for a legacy route without one', () => {
    expect(
      computeRouteCatalogDatasetId({
        name: 'DatasetTablePage',
        params: {},
        query: {},
      })
    ).toBeUndefined();
  });
});
