// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DatasetConfig } from '../types';
import { resolveView } from './resolveView';
import { ViewCatalogDataset, ViewRegistry } from './types';

const config = (name: string) =>
  ({ source: 'embedded', name }) as unknown as DatasetConfig;

const registry: ViewRegistry = {
  catalogDatasets: { 'museums.pois': config('override') },
  keys: {
    'opendatahub-content/v1/ODHActivityPoi': config('poi'),
    'opendatahub-timeseries/v2/ParkingStation/realtime': config('parking'),
  },
  wildcards: {
    'opendatahub-timeseries/v2/*/static': config('static'),
    'opendatahub-timeseries/v2/*/realtime': config('realtime'),
  },
};

const catalogDataset = (
  id: string,
  name: string,
  version: string,
  entity: string,
  nature: string
): ViewCatalogDataset => ({ id, standard: { name, version, entity }, nature });

describe('resolveView', () => {
  it('prefers a dataset override over everything', () => {
    const resolution = resolveView(
      registry,
      catalogDataset(
        'museums.pois',
        'opendatahub-content',
        'v1',
        'ODHActivityPoi',
        'static'
      )
    );
    expect(resolution).toMatchObject({
      level: 'dataset',
      key: 'dataset:museums.pois',
    });
  });

  it('matches name, version and entity without nature', () => {
    const resolution = resolveView(
      registry,
      catalogDataset(
        'shops.pois',
        'opendatahub-content',
        'v1',
        'ODHActivityPoi',
        'static'
      )
    );
    expect(resolution).toMatchObject({
      level: 'exact',
      key: 'opendatahub-content/v1/ODHActivityPoi',
    });
  });

  it('matches an exact key with nature before a wildcard', () => {
    const resolution = resolveView(
      registry,
      catalogDataset(
        'p.latest',
        'opendatahub-timeseries',
        'v2',
        'ParkingStation',
        'realtime'
      )
    );
    expect(resolution).toMatchObject({
      level: 'exact',
      key: 'opendatahub-timeseries/v2/ParkingStation/realtime',
    });
  });

  it('matches an authored wildcard by nature', () => {
    const resolution = resolveView(
      registry,
      catalogDataset(
        'p.inventory',
        'opendatahub-timeseries',
        'v2',
        'ParkingStation',
        'static'
      )
    );
    expect(resolution).toMatchObject({
      level: 'wildcard',
      key: 'opendatahub-timeseries/v2/*/static',
    });
  });

  it('reports the key that has no view instead of guessing', () => {
    const resolution = resolveView(
      registry,
      catalogDataset(
        'a.features',
        'opendatahub-content',
        'v1',
        'AccommodationFeatures',
        'static'
      )
    );
    expect(resolution).toEqual({
      level: 'none',
      key: 'opendatahub-content/v1/AccommodationFeatures/static',
    });
  });

  it('does not match another version', () => {
    const resolution = resolveView(
      registry,
      catalogDataset(
        'x',
        'opendatahub-content',
        'v2',
        'ODHActivityPoi',
        'static'
      )
    );
    expect(resolution.level).toBe('none');
  });
});
