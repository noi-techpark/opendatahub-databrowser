// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  emptyChooseData,
  FACETS,
  facetValues,
  narrowCollections,
} from './chooseData';
import {
  decodeChooseData,
  encodeChooseData,
  ownsChooseDataKey,
} from './chooseDataUrlState';
import type {
  CollectionOption,
  CatalogDatasetOption,
} from './collectionOptions';

const option = (
  id: string,
  nature: string,
  provider: string,
  unavailable?: 'no-view'
): CatalogDatasetOption =>
  ({
    id,
    title: id,
    nature,
    deprecated: false,
    tools: [],
    unavailable,
    summary: {
      standard: { name: 'opendatahub-timeseries' },
      providers: [{ provider: { name: provider }, closed: false }],
    },
  }) as unknown as CatalogDatasetOption;

const collection = (
  id: string,
  categories: string[],
  catalogDatasets: CatalogDatasetOption[]
): CollectionOption => ({
  id,
  title: id,
  categories,
  catalogDatasets,
  openable: catalogDatasets.filter((d) => d.unavailable == null),
});

const options = [
  collection(
    'air',
    ['environment'],
    [option('air.a22', 'realtime', 'A22'), option('air.appa', 'static', 'APPA')]
  ),
  collection(
    'parking',
    ['mobility'],
    [option('parking.a22', 'realtime', 'A22')]
  ),
  collection(
    'gtfs',
    ['mobility'],
    [option('gtfs.sta', 'static', 'STA', 'no-view')]
  ),
];

describe('narrowCollections and facetValues', () => {
  it('counts the collections each value lists, under the other choices only', () => {
    const state = emptyChooseData();
    state.facets.provider = ['A22'];
    expect(facetValues(options, state, 'provider')).toEqual([
      { value: 'A22', count: 2 },
      { value: 'APPA', count: 1 },
      { value: 'STA', count: 0 },
    ]);
    // In the catalog's order of natures
    expect(facetValues(options, state, 'nature')).toEqual([
      { value: 'static', count: 0 },
      { value: 'realtime', count: 2 },
    ]);
  });

  it('counts under the search too, a collection only where a dataset with the value is found', () => {
    const state = emptyChooseData();
    state.q = 'appa';
    expect(facetValues(options, state, 'provider')).toEqual([
      { value: 'A22', count: 0 },
      { value: 'APPA', count: 1 },
      { value: 'STA', count: 0 },
    ]);
    expect(facetValues(options, state, 'category')).toEqual([
      { value: 'mobility', count: 0 },
      { value: 'environment', count: 1 },
    ]);
  });

  it('leaves the lists as they are while nothing is chosen', () => {
    expect(narrowCollections(options, emptyChooseData().facets)).toBe(options);
  });

  it('keeps of a collection the datasets that pass every choice, and only a collection it can open', () => {
    const state = emptyChooseData();
    state.facets.nature = ['static'];
    const narrowed = narrowCollections(options, state.facets);
    expect(narrowed.map((d) => d.id)).toEqual(['air']);
    expect(narrowed[0].catalogDatasets.map((d) => d.id)).toEqual(['air.appa']);
    expect(narrowed[0].openable.map((d) => d.id)).toEqual(['air.appa']);
  });
});

describe('the choose data address', () => {
  it('round-trips a search and the chosen facets', () => {
    const state = emptyChooseData();
    state.q = 'air a22';
    state.facets.category = ['environment'];
    state.facets.provider = ['A22', 'APPA'];
    expect(decodeChooseData(encodeChooseData(state) as never)).toEqual(state);
    expect(encodeChooseData(emptyChooseData())).toEqual({});
  });
});

it('owns every key the choose data address writes, so the picker keeps only foreign ones', () => {
  const state = emptyChooseData();
  state.q = 'air';
  for (const facet of FACETS) state.facets[facet] = ['x'];
  expect(
    Object.keys(encodeChooseData(state)).filter(
      (key) => !ownsChooseDataKey(key)
    )
  ).toEqual([]);
});
