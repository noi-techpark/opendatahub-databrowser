// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import type { DatasetSummary, DistributionSummary } from '../catalog/types';
import datasets from './__fixtures__/datasets.json';
import distributions from './__fixtures__/distributions.json';
import mapDatasets from './__fixtures__/map-datasets.json';
import mapDistributions from './__fixtures__/map-distributions.json';
import {
  categories,
  categoryLabelKey,
  datasetToggleState,
  datasetsInCategory,
  keepOneFeed,
  mappableDistributions,
  toggleDataset,
} from './rail';

const ds = datasets.items as DatasetSummary[];

const all = distributions.items as DistributionSummary[];

const mappable = mappableDistributions('accommodation', all, ds);

const two = [mappable[0], { ...mappable[0], id: 'second' }];

it('lists the categories of the catalog', () => {
  expect(categories(ds)).toContain('tourism');
});

it('keeps only the datasets of a category', () => {
  expect(
    datasetsInCategory(ds, 'tourism').every((d) =>
      d.categories.includes('tourism')
    )
  ).toBe(true);
  expect(datasetsInCategory(ds, 'missing')).toEqual([]);
});

it('maps the distributions of a dataset preview', () => {
  expect(mappable.length).toBeGreaterThan(0);
});

it('ignores a preview key without its distribution', () => {
  const mapDs = mapDatasets.items as DatasetSummary[];
  const mapAll = mapDistributions.items as DistributionSummary[];
  const original = mappableDistributions('parking-stations', mapAll, mapDs);
  expect(original).toHaveLength(2);
  const fewer = mapAll.filter((d) => d.id !== original[0].id);
  expect(mappableDistributions('parking-stations', fewer, mapDs)).toHaveLength(
    1
  );
});

it('derives the toggle state of a dataset from its distributions', () => {
  expect(datasetToggleState(two, new Set(two.map(({ id }) => id)))).toBe('on');
  expect(datasetToggleState(two, new Set([two[0].id]))).toBe('partial');
  expect(datasetToggleState(two, new Set())).toBe('off');
});

it('toggles every distribution of a dataset and keeps the others', () => {
  const enabled = toggleDataset(two, new Set(['other']), true);
  expect(enabled).toEqual(new Set(['other', two[0].id, 'second']));
  expect(toggleDataset(two, enabled, false)).toEqual(new Set(['other']));
});

it('names the label key of a category', () => {
  expect(categoryLabelKey('agriculture')).toBe('home.categories.agriculture');
});

const feeds = new Set(['bus', 'train']);

it('replaces the live feed on the map by the one switched on', () => {
  expect(
    keepOneFeed(
      new Set(['parking', 'bus', 'train']),
      new Set(['parking', 'bus']),
      feeds
    )
  ).toEqual({
    enabled: new Set(['parking', 'train']),
    replaced: 'bus',
    refused: false,
  });
});

it('switches on only the first feed of a dataset turned on as a whole', () => {
  expect(keepOneFeed(new Set(['bus', 'train']), new Set(), feeds)).toEqual({
    enabled: new Set(['bus']),
    replaced: undefined,
    refused: true,
  });
});

it('keeps the first of two feeds a link names', () => {
  const link = new Set(['train', 'bus']);
  expect(keepOneFeed(link, link, feeds)).toEqual({
    enabled: new Set(['train']),
    replaced: 'bus',
    refused: false,
  });
});

it('leaves a single feed alone', () => {
  expect(keepOneFeed(new Set(['parking', 'bus']), new Set(), feeds)).toEqual({
    enabled: new Set(['parking', 'bus']),
    refused: false,
  });
});
