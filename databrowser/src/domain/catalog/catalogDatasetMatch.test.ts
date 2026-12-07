// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type {
  CollectionOption,
  CatalogDatasetOption,
} from './collectionOptions';
import { searchCollectionOptions } from './collectionOptions';
import type { CatalogDatasetSummary } from './types';

const option = (
  id: string,
  title: string,
  nature: string,
  standard: string,
  providers: string[]
): CatalogDatasetOption => ({
  id,
  title,
  nature,
  deprecated: false,
  tools: [],
  summary: {
    id,
    standard: { name: standard },
    providers: providers.map((name) => ({ provider: { name }, closed: false })),
  } as CatalogDatasetSummary,
});

const collection = (
  id: string,
  title: string,
  catalogDatasets: CatalogDatasetOption[]
): CollectionOption => ({
  id,
  title,
  categories: [],
  catalogDatasets,
  openable: catalogDatasets,
});

// Titles as the catalog writes them: provider, then nature or format
const options = [
  collection('parking-stations', 'Parking stations', [
    option(
      'parking-stations.sta.static',
      'Parking stations by STA, static',
      'static',
      'opendatahub-timeseries',
      ['STA']
    ),
    option(
      'parking-stations.bolzano.timeseries',
      'Parking stations by the Municipality of Bolzano, timeseries',
      'realtime',
      'opendatahub-timeseries',
      ['Municipality of Bolzano']
    ),
  ]),
  collection('road-weather', 'Road weather', [
    option(
      'road-weather.trento.static',
      'Road weather stations by the Province of Trento, static',
      'static',
      'opendatahub-timeseries',
      ['Province of Trento']
    ),
    option(
      'road-weather.trento.timeseries',
      'Road weather stations by the Province of Trento, timeseries',
      'realtime',
      'opendatahub-timeseries',
      ['Province of Trento']
    ),
  ]),
  collection('public-transport', 'Public transport', [
    option(
      'public-transport.sta.gtfs-rt.vehicles',
      'STA vehicle positions (GTFS-RT protobuf)',
      'realtime',
      'gtfs-rt',
      ['STA']
    ),
    option(
      'public-transport.sasa.gtfs',
      'SASA timetables (GTFS)',
      'static',
      'gtfs',
      ['SASA']
    ),
  ]),
];

const found = (search: string) =>
  Object.fromEntries(
    searchCollectionOptions(options, search).map((match) => [
      match.collection.id,
      match.catalogDatasets.map(({ id }) => id),
    ])
  );

describe('the search of the collection selector', () => {
  it.each([
    [
      'a provider or a name by the start of a word, never the nature "static"',
      'sta',
      {
        'parking-stations': [
          'parking-stations.sta.static',
          'parking-stations.bolzano.timeseries',
        ],
        'road-weather': [
          'road-weather.trento.static',
          'road-weather.trento.timeseries',
        ],
        'public-transport': ['public-transport.sta.gtfs-rt.vehicles'],
      },
    ],
    [
      'a provider among the names',
      'sta vehicle',
      { 'public-transport': ['public-transport.sta.gtfs-rt.vehicles'] },
    ],
    ['a nature or format word alone finds nothing', 'static', {}],
    ['nor does a format', 'gtfs', {}],
    [
      'every word must match, each by the start of a word',
      'road tren',
      {
        'road-weather': [
          'road-weather.trento.static',
          'road-weather.trento.timeseries',
        ],
      },
    ],
    ['a word inside another does not match', 'rento', {}],
    [
      'only the matching datasets of a collection are kept',
      'parking bolzano',
      { 'parking-stations': ['parking-stations.bolzano.timeseries'] },
    ],
    [
      'a collection title keeps all its datasets',
      'weather',
      {
        'road-weather': [
          'road-weather.trento.static',
          'road-weather.trento.timeseries',
        ],
      },
    ],
    [
      'the words of a title other than its kind',
      'timetab sasa',
      {
        'public-transport': ['public-transport.sasa.gtfs'],
      },
    ],
  ])('%s: "%s"', (_, search, expected) => {
    expect(found(search)).toEqual(expected);
  });

  it('puts the collections and datasets a search word names whole first', () => {
    expect(Object.keys(found('sta'))).toEqual([
      'parking-stations',
      'public-transport',
      'road-weather',
    ]);
    expect(found('bolzano parking')['parking-stations']).toEqual([
      'parking-stations.bolzano.timeseries',
    ]);
  });
});
