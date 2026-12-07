// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DatasetConfig } from '../datasets/config/types';
import { ViewRegistry } from '../datasets/config/registry/types';
import {
  buildCollectionOptions,
  searchCollectionOptions,
} from './collectionOptions';
import { CatalogTool, CollectionSummary, CatalogDatasetSummary } from './types';

const config = {} as DatasetConfig;

const registry: ViewRegistry = {
  catalogDatasets: {},
  keys: {
    'opendatahub-content/v1/Accommodation': config,
    'opendatahub-content/v1/AccommodationRoom': config,
  },
  wildcards: {},
};

const catalogDataset = (
  id: string,
  collectionId: string,
  standard: CatalogDatasetSummary['standard'],
  lifecycle: CatalogDatasetSummary['lifecycle'] = 'supported',
  nature: CatalogDatasetSummary['nature'] = 'static'
): CatalogDatasetSummary => ({
  id,
  collectionId,
  title: { en: id },
  standard,
  mediaType: 'application/json',
  nature,
  lifecycle,
  providers: [],
  closed: false,
  accessURL: `https://tourism.api.opendatahub.com/v1/${standard.entity}`,
  health: 'reachable',
});

const content = (entity: string) => ({
  name: 'opendatahub-content',
  version: 'v1',
  entity,
});

const collection = (id: string, title: string): CollectionSummary => ({
  id,
  detail: { en: { title } },
  hasLanguage: ['en'],
  tags: [],
  standards: [],
  categories: [],
});

const tools: CatalogTool[] = [
  {
    id: 'databrowser',
    detail: { en: { title: 'Open in the databrowser' } },
    urlTemplate: 'https://databrowser/{datasetId}',
    appliesTo: { standards: ['opendatahub-content'], natures: [] },
  },
  {
    id: 'map',
    detail: { en: { title: 'Open in the map' } },
    urlTemplate: 'https://map/{datasetId}',
    appliesTo: { standards: ['opendatahub-content'], natures: [] },
  },
];

const collections = [
  collection('accommodation', 'Accommodation'),
  collection('museums', 'Museums'),
  collection('sta', 'STA public transport'),
];

const catalogDatasets = [
  catalogDataset(
    'accommodation.rooms',
    'accommodation',
    content('AccommodationRoom')
  ),
  catalogDataset(
    'accommodation.accommodations',
    'accommodation',
    content('Accommodation')
  ),
  catalogDataset(
    'accommodation.features',
    'accommodation',
    content('AccommodationFeatures'),
    'deprecated'
  ),
  catalogDataset('museums.pois', 'museums', content('Accommodation')),
  catalogDataset(
    'museums.visits-archive',
    'museums',
    { name: 'opendatahub-timeseries', version: 'v2', entity: 'Museum' },
    'supported',
    'archive'
  ),
  catalogDataset('sta.epip', 'sta', { name: 'netex-epip' }),
  catalogDataset('old.thing', 'old', content('Accommodation'), 'retired'),
];

const build = () =>
  buildCollectionOptions(
    collections,
    catalogDatasets,
    tools,
    'en',
    'databrowser',
    registry
  );

describe('buildCollectionOptions', () => {
  it('lists collections with at least one openable dataset, sorted by title', () => {
    expect(build().map(({ id }) => id)).toEqual(['accommodation', 'museums']);
  });

  it('never lists retired datasets', () => {
    expect(build().some(({ id }) => id === 'old')).toBe(false);
  });

  it('puts openable datasets first and disables the ones without a view', () => {
    const accommodation = build().find(({ id }) => id === 'accommodation')!;
    expect(
      accommodation.catalogDatasets.map(({ id, unavailable }) => [
        id,
        unavailable,
      ])
    ).toEqual([
      ['accommodation.accommodations', undefined],
      ['accommodation.rooms', undefined],
      ['accommodation.features', 'no-view'],
    ]);
    expect(accommodation.openable).toHaveLength(2);
  });

  it('offers other tools for a dataset without a view, not the databrowser itself', () => {
    const features = build()
      .find(({ id }) => id === 'accommodation')!
      .catalogDatasets.find(({ id }) => id === 'accommodation.features')!;
    expect(features.tools.map(({ id }) => id)).toEqual(['map']);
    expect(features.viewKey).toBe(
      'opendatahub-content/v1/AccommodationFeatures/static'
    );
    expect(features.deprecated).toBe(true);
  });

  it('lists a nature no viewer of the standard takes as not supported yet', () => {
    const archive = build()
      .find(({ id }) => id === 'museums')!
      .catalogDatasets.find(({ id }) => id === 'museums.visits-archive')!;
    expect(archive.unavailable).toBe('unsupported-nature');
    expect(archive.viewKey).toBeUndefined();
  });

  it('skips the second level when one dataset is openable', () => {
    expect(build().find(({ id }) => id === 'museums')!.openable).toHaveLength(
      1
    );
  });

  it('does not list a collection of an unsupported standard', () => {
    expect(build().some(({ id }) => id === 'sta')).toBe(false);
  });
});

describe('searchCollectionOptions', () => {
  const options = buildCollectionOptions(
    [
      collection('accommodation', 'Accommodation'),
      collection('museums', 'Culture'),
    ],
    [
      catalogDataset(
        'accommodation.all',
        'accommodation',
        content('Accommodation')
      ),
      catalogDataset(
        'accommodation.rooms',
        'accommodation',
        content('AccommodationRoom')
      ),
      catalogDataset('museums.pois', 'museums', content('Accommodation')),
    ],
    [],
    'en',
    'databrowser',
    registry
  );

  it('lists every collection for an empty term', () => {
    expect(
      searchCollectionOptions(options, ' ').map((m) => m.collection.id)
    ).toEqual(['accommodation', 'museums']);
  });

  it('matches a collection by its title and a dataset by its title or id', () => {
    const [byTitle] = searchCollectionOptions(options, 'cultur');
    expect(byTitle.collection.id).toBe('museums');
    expect([...byTitle.matched]).toEqual(['museums.pois']);
    expect(byTitle.catalogDatasets).toEqual(byTitle.collection.catalogDatasets);

    const [byId] = searchCollectionOptions(options, 'accommodation.ro');
    expect([...byId.matched]).toEqual(['accommodation.rooms']);
    expect(byId.catalogDatasets.map(({ id }) => id)).toEqual([
      'accommodation.rooms',
    ]);
    expect(searchCollectionOptions(options, 'nothing')).toEqual([]);
  });

  it('finds every word of a search, each in the collection, the dataset or its provider', () => {
    const withProvider = buildCollectionOptions(
      [collection('air', 'Air quality')],
      [
        {
          ...catalogDataset('air.a22', 'air', content('Accommodation')),
          providers: [{ provider: { name: 'A22' }, closed: false }],
        },
        {
          ...catalogDataset('air.appa', 'air', content('Accommodation')),
          providers: [{ provider: { name: 'APPA Bolzano' }, closed: false }],
        },
      ],
      [],
      'en',
      'databrowser',
      registry
    );
    const [found] = searchCollectionOptions(withProvider, 'air a22');
    expect([...found.matched]).toEqual(['air.a22']);
    expect(searchCollectionOptions(withProvider, 'air trento')).toEqual([]);
  });

  it('carries the categories of each collection', () => {
    expect(options.map((o) => o.categories)).toEqual([[], []]);
  });
});
