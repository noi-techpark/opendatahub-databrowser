// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DatasetConfig } from '../datasets/config/types';
import { ViewRegistry } from '../datasets/config/registry/types';
import { buildDatasetOptions } from './datasetOptions';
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

  it('lists the datasets and distributions of catalog formats before the others', () => {
    const options = buildDatasetOptions(
      [...datasets, dataset('transit', 'Transit')],
      [
        ...distributions,
        distribution('transit.timetables', 'transit', { name: 'gtfs' }),
        distribution('museums.timetables', 'museums', { name: 'gtfs' }),
      ],
      tools,
      'en',
      'databrowser',
      registry
    );
    expect(options.map(({ id, catalogFormat }) => [id, catalogFormat])).toEqual(
      [
        ['museums', true],
        ['transit', true],
        ['accommodation', false],
      ]
    );
    expect(
      options
        .find(({ id }) => id === 'museums')!
        .distributions.map(({ id }) => id)
    ).toEqual(['museums.timetables', 'museums.pois', 'museums.visits-archive']);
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
