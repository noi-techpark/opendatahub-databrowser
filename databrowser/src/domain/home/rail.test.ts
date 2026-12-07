// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import type {
  CollectionSummary,
  CatalogDatasetSummary,
} from '../catalog/types';
import collections from './__fixtures__/collections.json';
import catalogDatasets from './__fixtures__/datasets.json';
import mapCollections from './__fixtures__/map-collections.json';
import mapCatalogDatasets from './__fixtures__/map-datasets.json';
import {
  categories,
  categoryLabelKey,
  collectionToggleState,
  collectionsInCategory,
  keepOneFeed,
  mappableCatalogDatasets,
  toggleCollection,
} from './rail';

const colls = collections.items as CollectionSummary[];

const all = catalogDatasets.items as CatalogDatasetSummary[];

const mappable = mappableCatalogDatasets('accommodation', all, colls);

const two = [mappable[0], { ...mappable[0], id: 'second' }];

it('lists the categories of the catalog', () => {
  expect(categories(colls)).toContain('tourism');
});

it('keeps only the collections of a category', () => {
  expect(
    collectionsInCategory(colls, 'tourism').every((d) =>
      d.categories.includes('tourism')
    )
  ).toBe(true);
  expect(collectionsInCategory(colls, 'missing')).toEqual([]);
});

it('maps the datasets of a collection preview', () => {
  expect(mappable.length).toBeGreaterThan(0);
});

it('ignores a preview key without its dataset', () => {
  const mapDs = mapCollections.items as CollectionSummary[];
  const mapAll = mapCatalogDatasets.items as CatalogDatasetSummary[];
  const original = mappableCatalogDatasets('parking-stations', mapAll, mapDs);
  expect(original).toHaveLength(2);
  const fewer = mapAll.filter((d) => d.id !== original[0].id);
  expect(
    mappableCatalogDatasets('parking-stations', fewer, mapDs)
  ).toHaveLength(1);
});

it('derives the toggle state of a collection from its datasets', () => {
  expect(collectionToggleState(two, new Set(two.map(({ id }) => id)))).toBe(
    'on'
  );
  expect(collectionToggleState(two, new Set([two[0].id]))).toBe('partial');
  expect(collectionToggleState(two, new Set())).toBe('off');
});

it('toggles every dataset of a collection and keeps the others', () => {
  const enabled = toggleCollection(two, new Set(['other']), true);
  expect(enabled).toEqual(new Set(['other', two[0].id, 'second']));
  expect(toggleCollection(two, enabled, false)).toEqual(new Set(['other']));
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

it('switches on only the first feed of a collection turned on as a whole', () => {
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
