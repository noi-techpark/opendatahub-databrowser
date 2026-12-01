// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { chooseDatasets, emptyChooseData, facetValues } from './chooseData';
import { decodeChooseData, encodeChooseData } from './chooseDataUrlState';
import type { DatasetOption, DistributionOption } from './datasetOptions';

const option = (
  id: string,
  nature: string,
  provider: string,
  unavailable?: 'no-view'
): DistributionOption =>
  ({
    id,
    title: id,
    nature,
    deprecated: false,
    tools: [],
    unavailable,
    summary: {
      standard: { name: 'opendatahub-timeseries' },
      providers: [{ name: provider }],
    },
  }) as unknown as DistributionOption;

const dataset = (
  id: string,
  categories: string[],
  distributions: DistributionOption[]
): DatasetOption => ({
  id,
  title: id,
  categories,
  distributions,
  openable: distributions.filter((d) => d.unavailable == null),
});

const options = [
  dataset(
    'air',
    ['environment'],
    [option('air.a22', 'realtime', 'A22'), option('air.appa', 'static', 'APPA')]
  ),
  dataset('parking', ['mobility'], [option('parking.a22', 'realtime', 'A22')]),
  dataset(
    'gtfs',
    ['mobility'],
    [option('gtfs.sta', 'static', 'STA', 'no-view')]
  ),
];

describe('chooseDatasets and facetValues', () => {
  it('counts the datasets each value lists, under the other choices only', () => {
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

  it('lists a dataset only for a distribution it can open', () => {
    expect(
      chooseDatasets(options, emptyChooseData()).map((m) => m.dataset.id)
    ).toEqual(['air', 'parking']);
  });

  it('keeps of a dataset the distributions that pass every choice', () => {
    const state = emptyChooseData();
    state.facets.nature = ['static'];
    expect(
      chooseDatasets(options, state).map((m) =>
        m.distributions.map((d) => d.id)
      )
    ).toEqual([['air.appa']]);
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
