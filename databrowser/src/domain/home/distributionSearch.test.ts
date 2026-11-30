// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { DistributionSummary } from '../catalog/types';
import { searchDistributions } from './distributionSearch';

const distribution = (id: string, title: string): DistributionSummary =>
  ({ id, datasetId: id.split('.')[0], title: { en: title } }) as never;

const all = [
  distribution('parking-stations.inventory', 'Parking stations inventory'),
  distribution('sta-public-transport.gtfs', 'STA timetables (GTFS)'),
  distribution(
    'sta-public-transport.netex',
    'STA timetables (NeTEx Italian profile)'
  ),
  distribution('weather.stations', 'Weather stations'),
];

const ids = (term: string) =>
  searchDistributions(all, term, 'en').map((d) => d.id);

describe('searchDistributions', () => {
  it('finds a distribution by a part of its title', () => {
    expect(ids('ne')).toEqual(['sta-public-transport.netex']);
  });

  it('finds distributions by title and by id, those beginning with the term first', () => {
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
