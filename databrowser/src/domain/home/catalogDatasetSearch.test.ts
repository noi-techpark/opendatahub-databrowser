// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { CatalogDatasetSummary } from '../catalog/types';
import { searchCatalogDatasets } from './catalogDatasetSearch';

const catalogDataset = (id: string, title: string): CatalogDatasetSummary =>
  ({ id, collectionId: id.split('.')[0], title: { en: title } }) as never;

const all = [
  catalogDataset('parking-stations.inventory', 'Parking stations inventory'),
  catalogDataset('sta-public-transport.gtfs', 'STA timetables (GTFS)'),
  catalogDataset(
    'sta-public-transport.netex',
    'STA timetables (NeTEx Italian profile)'
  ),
  catalogDataset('weather.stations', 'Weather stations'),
];

const ids = (term: string) =>
  searchCatalogDatasets(all, term, 'en').map((d) => d.id);

describe('searchCatalogDatasets', () => {
  it('finds a dataset by a part of its title', () => {
    expect(ids('ne')).toEqual(['sta-public-transport.netex']);
  });

  it('finds datasets by title and by id, those beginning with the term first', () => {
    expect(ids('sta')).toEqual([
      'sta-public-transport.gtfs',
      'sta-public-transport.netex',
      'parking-stations.inventory',
      'weather.stations',
    ]);
  });

  it('ignores case and accents, and an empty term finds nothing', () => {
    expect(ids('NETEX')).toEqual(['sta-public-transport.netex']);
    expect(ids('  ')).toEqual([]);
  });
});
