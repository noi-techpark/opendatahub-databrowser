// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DatasetConfig } from '../datasets/config/types';
import { ViewRegistry } from '../datasets/config/registry/types';
import { buildDatasetOptions, searchDatasetOptions } from './datasetOptions';
import { CatalogTool, DatasetSummary, DistributionSummary } from './types';

const config = {} as DatasetConfig;

const registry: ViewRegistry = {
  distributions: {},
  keys: {
    'opendatahub-content/v1/Accommodation': config,
    'opendatahub-content/v1/AccommodationRoom': config,
  },
  wildcards: {},
};

const distribution = (
  id: string,
  datasetId: string,
  standard: DistributionSummary['standard'],
  lifecycle: DistributionSummary['lifecycle'] = 'supported',
  nature: DistributionSummary['nature'] = 'static'
): DistributionSummary => ({
  id,
  datasetId,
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

const dataset = (id: string, title: string): DatasetSummary => ({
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
    urlTemplate: 'https://databrowser/{distributionId}',
    appliesTo: { standards: ['opendatahub-content'], natures: [] },
  },
  {
    id: 'map',
    detail: { en: { title: 'Open in the map' } },
    urlTemplate: 'https://map/{distributionId}',
    appliesTo: { standards: ['opendatahub-content'], natures: [] },
  },
];

const datasets = [
  dataset('accommodation', 'Accommodation'),
  dataset('museums', 'Museums'),
  dataset('sta', 'STA public transport'),
];

const distributions = [
  distribution(
    'accommodation.rooms',
    'accommodation',
    content('AccommodationRoom')
  ),
  distribution(
    'accommodation.accommodations',
    'accommodation',
    content('Accommodation')
  ),
  distribution(
    'accommodation.features',
    'accommodation',
    content('AccommodationFeatures'),
    'deprecated'
  ),
  distribution('museums.pois', 'museums', content('Accommodation')),
  distribution(
    'museums.visits-archive',
    'museums',
    { name: 'opendatahub-timeseries', version: 'v2', entity: 'Museum' },
    'supported',
    'archive'
  ),
  distribution('sta.epip', 'sta', { name: 'netex-epip' }),
  distribution('old.thing', 'old', content('Accommodation'), 'retired'),
];

const build = () =>
  buildDatasetOptions(
    datasets,
    distributions,
    tools,
    'en',
    'databrowser',
    registry
  );

describe('buildDatasetOptions', () => {
  it('lists datasets with at least one openable distribution, sorted by title', () => {
    expect(build().map(({ id }) => id)).toEqual(['accommodation', 'museums']);
  });

  it('never lists retired distributions', () => {
    expect(build().some(({ id }) => id === 'old')).toBe(false);
  });

  it('puts openable distributions first and disables the ones without a view', () => {
    const accommodation = build().find(({ id }) => id === 'accommodation')!;
    expect(
      accommodation.distributions.map(({ id, unavailable }) => [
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

  it('offers other tools for a distribution without a view, not the databrowser itself', () => {
    const features = build()
      .find(({ id }) => id === 'accommodation')!
      .distributions.find(({ id }) => id === 'accommodation.features')!;
    expect(features.tools.map(({ id }) => id)).toEqual(['map']);
    expect(features.viewKey).toBe(
      'opendatahub-content/v1/AccommodationFeatures/static'
    );
    expect(features.deprecated).toBe(true);
  });

  it('lists a nature no viewer of the standard takes as not supported yet', () => {
    const archive = build()
      .find(({ id }) => id === 'museums')!
      .distributions.find(({ id }) => id === 'museums.visits-archive')!;
    expect(archive.unavailable).toBe('unsupported-nature');
    expect(archive.viewKey).toBeUndefined();
  });

  it('skips the second level when one distribution is openable', () => {
    expect(build().find(({ id }) => id === 'museums')!.openable).toHaveLength(
      1
    );
  });

  it('does not list a dataset of an unsupported standard', () => {
    expect(build().some(({ id }) => id === 'sta')).toBe(false);
  });
});

describe('searchDatasetOptions', () => {
  const options = buildDatasetOptions(
    [dataset('accommodation', 'Accommodation'), dataset('museums', 'Culture')],
    [
      distribution(
        'accommodation.all',
        'accommodation',
        content('Accommodation')
      ),
      distribution(
        'accommodation.rooms',
        'accommodation',
        content('AccommodationRoom')
      ),
      distribution('museums.pois', 'museums', content('Accommodation')),
    ],
    [],
    'en',
    'databrowser',
    registry
  );

  it('lists every dataset for an empty term', () => {
    expect(searchDatasetOptions(options, ' ').map((m) => m.dataset.id)).toEqual(
      ['accommodation', 'museums']
    );
  });

  it('matches a dataset by its title and a distribution by its title or id', () => {
    const [byTitle] = searchDatasetOptions(options, 'cultur');
    expect(byTitle.dataset.id).toBe('museums');
    expect([...byTitle.matched]).toEqual(['museums.pois']);
    expect(byTitle.distributions).toEqual(byTitle.dataset.distributions);

    const [byId] = searchDatasetOptions(options, 'accommodation.ro');
    expect([...byId.matched]).toEqual(['accommodation.rooms']);
    expect(byId.distributions.map(({ id }) => id)).toEqual([
      'accommodation.rooms',
    ]);
    expect(searchDatasetOptions(options, 'nothing')).toEqual([]);
  });

  it('finds every word of a search, each in the dataset, the distribution or its provider', () => {
    const withProvider = buildDatasetOptions(
      [dataset('air', 'Air quality')],
      [
        {
          ...distribution('air.a22', 'air', content('Accommodation')),
          providers: [{ provider: { name: 'A22' }, closed: false }],
        },
        {
          ...distribution('air.appa', 'air', content('Accommodation')),
          providers: [{ provider: { name: 'APPA Bolzano' }, closed: false }],
        },
      ],
      [],
      'en',
      'databrowser',
      registry
    );
    const [found] = searchDatasetOptions(withProvider, 'air a22');
    expect([...found.matched]).toEqual(['air.a22']);
    expect(searchDatasetOptions(withProvider, 'air trento')).toEqual([]);
  });

  it('carries the categories of each dataset', () => {
    expect(options.map((o) => o.categories)).toEqual([[], []]);
  });
});
