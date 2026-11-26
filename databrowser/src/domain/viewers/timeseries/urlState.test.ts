// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { seriesKey } from '../../timeseries/seriesKey';
import {
  decodeSeriesList,
  decodeSeriesPage,
  decodeSeriesTable,
  DEFAULT_LIMIT,
  encodeSeriesList,
  encodeSeriesPage,
  encodeSeriesTable,
  SeriesListState,
  SeriesPageState,
} from './urlState';

const occupied = seriesKey({
  stype: 'ParkingStation',
  scode: '103',
  tname: 'occupied',
  mperiod: 300,
});
const plugs = seriesKey({
  stype: 'EChargingStation',
  scode: 'EC1',
  tname: 'echarging-plugs-state',
  mperiod: 120,
});
const plug1 = `${plugs}~plugs.1.status`;

// What the router hands back for an address
const fromUrl = (query: string) => {
  const params: Record<string, string | string[]> = {};
  for (const [name, value] of new URLSearchParams(query)) {
    const hit = params[name];
    params[name] =
      hit == null ? value : Array.isArray(hit) ? [...hit, value] : [hit, value];
  }
  return params;
};

const toUrl = (params: Record<string, string | string[]>) => {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value])
      search.append(name, v);
  }
  return search.toString();
};

const empty: SeriesListState = {
  limit: DEFAULT_LIMIT,
  offset: 0,
  types: [],
  stations: [],
  periods: [],
  selected: [],
  expanded: [],
};

describe('series list URL state', () => {
  it('reads an empty address as the first page of every series', () => {
    expect(decodeSeriesList({})).toEqual(empty);
    expect(encodeSeriesList(empty)).toEqual({});
  });

  it('keeps the legacy paging and filter of a .latest table', () => {
    expect(
      decodeSeriesList(
        fromUrl('where=sactive.eq.true&offset=200&limit=50&select=scode,mvalue')
      )
    ).toEqual({
      ...empty,
      where: 'sactive.eq.true',
      offset: 200,
      limit: 50,
    });
    expect(decodeSeriesList({ limit: '-1' }).limit).toBe(-1);
  });

  it.each<[string, Partial<SeriesListState>]>([
    ['paging', { limit: 50, offset: 100 }],
    [
      'filters',
      {
        q: 'Walther',
        types: ['occupied', 'free'],
        stations: ['103', 'SBB:03,413'],
        periods: [300, 600],
        active: true,
        forecast: false,
      },
    ],
    ['legacy where', { where: 'and(sactive.eq.true,mvalue.gt.10)' }],
    [
      'selection and leaves',
      { selected: [occupied, plug1], expanded: [plugs] },
    ],
  ])('reads back what it writes through an address: %s', (_, part) => {
    const state = { ...empty, ...part };
    expect(decodeSeriesList(fromUrl(toUrl(encodeSeriesList(state))))).toEqual(
      state
    );
  });

  it('drops what it cannot read', () => {
    expect(
      decodeSeriesList({
        limit: '0',
        offset: '-5',
        period: 'x,300,-1',
        active: 'yes',
        sel: `nonsense,${occupied},${occupied}`,
      })
    ).toEqual({ ...empty, periods: [300], selected: [occupied] });
  });
});

describe('series table URL state', () => {
  it('reads back its selection and expanded series', () => {
    const state = { selected: [plug1], expanded: [plugs] };
    expect(decodeSeriesTable(fromUrl(toUrl(encodeSeriesTable(state))))).toEqual(
      state
    );
    expect(encodeSeriesTable({ selected: [], expanded: [] })).toEqual({});
  });
});

describe('series page URL state', () => {
  it.each<SeriesPageState>([
    { tab: 'chart', leaves: [] },
    {
      range: { kind: 'preset', id: '3d' },
      tab: 'json',
      leaves: [plug1, `${plugs}~plugs.2.power`],
    },
    {
      range: {
        kind: 'custom',
        from: Date.UTC(2026, 10, 20),
        to: Date.UTC(2026, 10, 22),
      },
      tab: 'chart',
      leaves: [],
    },
  ])('reads back what it writes: %o', (state) => {
    expect(
      decodeSeriesPage(fromUrl(toUrl(encodeSeriesPage(state))), plugs)
    ).toEqual(state);
  });

  it('keeps only the leaves of its own series', () => {
    expect(
      decodeSeriesPage({ lv: `${plug1},${occupied}~a.b` }, plugs).leaves
    ).toEqual([plug1]);
  });
});
