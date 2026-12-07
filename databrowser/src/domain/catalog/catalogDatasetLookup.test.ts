// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  findCatalogDatasetForRoute,
  findCatalogDatasetsForRoute,
  normalizeFilter,
  sameQueryValue,
} from './catalogDatasetLookup';
import { CatalogDatasetSummary } from './types';

const catalogDataset = (
  id: string,
  name: string,
  accessURL: string
): CatalogDatasetSummary => ({
  id,
  collectionId: id.split('.')[0],
  title: { en: id },
  standard: { name, version: 'v1', entity: 'X' },
  mediaType: 'application/json',
  nature: 'static',
  lifecycle: 'supported',
  providers: [],
  closed: false,
  accessURL,
  health: 'reachable',
});

const content = 'opendatahub-content';
const catalogDatasets = [
  catalogDataset(
    'activities-and-pois.pois',
    content,
    'https://tourism.api.opendatahub.com/v1/ODHActivityPoi'
  ),
  catalogDataset(
    'museums.pois',
    content,
    'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?tagfilter=museums'
  ),
  catalogDataset(
    'parking-stations.latest',
    'opendatahub-timeseries',
    'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/*/latest'
  ),
];

type Query = Record<string, string | null | (string | null)[]>;

const find = (domain: string, path: string[], query: Query = {}) =>
  findCatalogDatasetForRoute(catalogDatasets, domain, path, query)?.id;

describe('findCatalogDatasetForRoute', () => {
  it('prefers the dataset with the most fixed query pairs', () => {
    expect(
      find('tourism', ['v1', 'ODHActivityPoi'], { tagfilter: 'museums' })
    ).toBe('museums.pois');
  });

  it('matches the unfiltered dataset of the same path', () => {
    expect(find('tourism', ['v1', 'ODHActivityPoi'], {})).toBe(
      'activities-and-pois.pois'
    );
    expect(find('tourism', ['v1', 'ODHActivityPoi'], { pagenumber: '2' })).toBe(
      'activities-and-pois.pois'
    );
  });

  it('matches nothing when the route changes a key that another dataset fixes', () => {
    expect(
      find('tourism', ['v1', 'ODHActivityPoi'], { tagfilter: 'hiking' })
    ).toBeUndefined();
  });

  it('matches a timeseries path by its adapter', () => {
    expect(
      find('mobility', ['v2', 'flat', 'ParkingStation', '*', 'latest'])
    ).toBe('parking-stations.latest');
  });

  it('never matches across API families', () => {
    expect(find('mobility', ['v1', 'ODHActivityPoi'])).toBeUndefined();
  });

  it('matches nothing for an unknown path', () => {
    expect(find('tourism', ['v1', 'Article'])).toBeUndefined();
  });

  it('matches nothing when two candidates are equally specific', () => {
    const twins = [
      catalogDataset('a.one', content, 'https://t.example/v1/Thing'),
      catalogDataset('b.two', content, 'https://t.example/v1/Thing'),
    ];
    expect(
      findCatalogDatasetForRoute(twins, 'tourism', ['v1', 'Thing'], {})
    ).toBeUndefined();
  });
});

describe('findCatalogDatasetsForRoute', () => {
  const ids = (candidates: CatalogDatasetSummary[], query: Query) =>
    findCatalogDatasetsForRoute(
      candidates,
      'tourism',
      ['v1', 'Thing'],
      query
    ).map(({ id }) => id);

  it('returns every tied winner that fixes what the route sets', () => {
    const twins = [
      catalogDataset(
        'a.one',
        content,
        'https://t.example/v1/Thing?tagfilter=x'
      ),
      catalogDataset(
        'b.two',
        content,
        'https://t.example/v1/Thing?tagfilter=x'
      ),
    ];
    expect(ids(twins, { tagfilter: 'x' })).toEqual(['a.one', 'b.two']);
  });

  it('drops tied winners that leave out a key the other one fixes', () => {
    const tied = [
      catalogDataset(
        'a.one',
        content,
        'https://t.example/v1/Thing?tagfilter=x'
      ),
      catalogDataset(
        'b.two',
        content,
        'https://t.example/v1/Thing?active=true'
      ),
    ];
    expect(ids(tied, { tagfilter: 'x', active: 'true' })).toEqual([]);
  });
});

const liftsFilter = "in(TagIds.[],'lifts')";
const doctorsFilter = "in(TagIds.[],'doctors pharmacies')";
const poiUrl = 'https://tourism.api.opendatahub.com/v1/ODHActivityPoi';
const poiPath = ['v1', 'ODHActivityPoi'];

// The live catalog: one unfiltered dataset, tagfilter ones, rawfilter ones
const poiCatalogDatasets = [
  catalogDataset('activities-and-pois.pois', content, poiUrl),
  catalogDataset('museums.pois', content, `${poiUrl}?tagfilter=museums`),
  catalogDataset('hiking-trails.pois', content, `${poiUrl}?tagfilter=hiking`),
  catalogDataset(
    'lifts.pois',
    content,
    `${poiUrl}?rawfilter=${encodeURIComponent(liftsFilter)}`
  ),
  catalogDataset(
    'doctors-and-pharmacies.pois',
    content,
    `${poiUrl}?rawfilter=${encodeURIComponent(doctorsFilter)}`
  ),
];

const findPoi = (query: Query) =>
  findCatalogDatasetForRoute(poiCatalogDatasets, 'tourism', poiPath, query)?.id;

describe('findCatalogDatasetForRoute with a user filter', () => {
  const cases: [string, Query, string | undefined][] = [
    [
      'the unfiltered dataset keeps a user rawfilter',
      { rawfilter: 'eq(Active,true)' },
      'activities-and-pois.pois',
    ],
    [
      'a tagfilter dataset keeps a user rawfilter',
      { tagfilter: 'museums', rawfilter: 'eq(Active,true)' },
      'museums.pois',
    ],
    [
      'a rawfilter equal to a sibling fixed one selects that sibling',
      { rawfilter: liftsFilter },
      'lifts.pois',
    ],
    [
      'a sibling fixed rawfilter with other blanks still selects it',
      { rawfilter: "in( TagIds.[] ,  'lifts' )" },
      'lifts.pois',
    ],
    [
      'a sibling fixed rawfilter repeated with the same meaning selects it',
      { rawfilter: [liftsFilter, liftsFilter] },
      'lifts.pois',
    ],
    [
      'blanks inside a quoted literal are part of the value',
      { rawfilter: "in(TagIds.[],'doctors  pharmacies')" },
      'activities-and-pois.pois',
    ],
    [
      'a sibling fixed rawfilter with a tagfilter dataset is ambiguous',
      { rawfilter: liftsFilter, tagfilter: 'museums' },
      undefined,
    ],
    [
      'a sibling fixed rawfilter with an unknown tagfilter changes a fixed key',
      { rawfilter: liftsFilter, tagfilter: 'nothing' },
      undefined,
    ],
    [
      'a rawfilter that contains a sibling fixed expression is a user filter',
      { rawfilter: `and(${liftsFilter},eq(Active,true))` },
      'activities-and-pois.pois',
    ],
    [
      'a rawfilter that contains a sibling fixed expression keeps the tagfilter match',
      {
        tagfilter: 'museums',
        rawfilter: `and(${liftsFilter},eq(Active,true))`,
      },
      'museums.pois',
    ],
    [
      'a different tagfilter value matches its own dataset',
      { tagfilter: 'hiking', rawfilter: 'eq(Active,true)' },
      'hiking-trails.pois',
    ],
    [
      'an unknown tagfilter value matches nothing, whatever the rawfilter',
      { tagfilter: 'unknown', rawfilter: 'eq(Active,true)' },
      undefined,
    ],
    [
      'several tagfilter values match nothing',
      { tagfilter: ['museums', 'hiking'] },
      undefined,
    ],
    [
      'a repeated tagfilter that equals the fixed value once still differs',
      { tagfilter: ['museums', 'museums'] },
      undefined,
    ],
    [
      'two different rawfilters match nothing, the catalog applies only one',
      { rawfilter: ['eq(Active,true)', 'eq(Active,false)'] },
      undefined,
    ],
    [
      'the same user rawfilter twice counts once',
      { rawfilter: ['eq(Active,true)', 'eq(Active, true)'] },
      'activities-and-pois.pois',
    ],
    [
      'an empty rawfilter is no filter',
      { rawfilter: '' },
      'activities-and-pois.pois',
    ],
    [
      'an empty rawfilter beside a different one is no conflict',
      { rawfilter: ['', 'eq(Active,true)'] },
      'activities-and-pois.pois',
    ],
    [
      'a rawfilter without a value is no filter',
      { rawfilter: null },
      'activities-and-pois.pois',
    ],
    [
      'an empty tagfilter still changes what other datasets fix',
      { tagfilter: '' },
      undefined,
    ],
    [
      'a parameter name in another case matches nothing',
      { RawFilter: 'eq(Active,true)' },
      undefined,
    ],
    [
      'a fixed parameter name in another case matches nothing',
      { Tagfilter: 'museums' },
      undefined,
    ],
    [
      'the exact tagfilter name still matches next to an unrelated capitalised key',
      { tagfilter: 'museums', Foo: 'bar' },
      'museums.pois',
    ],
    [
      'parameters that select nothing never matter',
      {
        pagenumber: '3',
        pagesize: '50',
        language: 'de',
        select: 'Id,Detail.de.Title',
        rawsort: 'Id',
        searchfilter: 'castle',
        limit: '5',
        offset: '10',
      },
      'activities-and-pois.pois',
    ],
    [
      'parameters that select nothing do not disturb a tagfilter match',
      { tagfilter: 'museums', pagenumber: '3', searchfilter: 'castle' },
      'museums.pois',
    ],
  ];

  it.each(cases)('%s', (_name, query, expected) => {
    expect(findPoi(query)).toBe(expected);
  });

  it('treats a rawfilter fixed with repeated values as not combinable', () => {
    const repeated = [
      catalogDataset('a.pois', content, poiUrl),
      catalogDataset('b.pois', content, `${poiUrl}?rawfilter=x&rawfilter=y`),
    ];
    expect(
      findCatalogDatasetForRoute(repeated, 'tourism', poiPath, {
        rawfilter: 'eq(Active,true)',
      })
    ).toBeUndefined();
    expect(
      findCatalogDatasetForRoute(repeated, 'tourism', poiPath, {
        rawfilter: ['x', 'y'],
      })?.id
    ).toBe('b.pois');
  });

  it('blocks the winner when a sibling that fixes more keys is asked by its filter', () => {
    const siblings = [
      catalogDataset('a.pois', content, poiUrl),
      catalogDataset(
        'b.pois',
        content,
        `${poiUrl}?rawfilter=eq(Active,true)&tagfilter=museums`
      ),
    ];
    expect(
      findCatalogDatasetForRoute(siblings, 'tourism', poiPath, {
        rawfilter: 'eq(Active,true)',
      })
    ).toBeUndefined();
    expect(
      findCatalogDatasetForRoute(siblings, 'tourism', poiPath, {
        rawfilter: 'eq(Active,false)',
      })?.id
    ).toBe('a.pois');
  });
});

describe('findCatalogDatasetForRoute on the timeseries API', () => {
  const flat = 'https://mobility.api.opendatahub.com/v2/flat';
  const path = ['v2', 'flat', 'ParkingStation'];
  const series = 'opendatahub-timeseries';
  const plain = [
    catalogDataset('parking.inventory', series, `${flat}/ParkingStation`),
  ];
  const fixing = [
    ...plain,
    catalogDataset(
      'parking.free',
      series,
      `${flat}/ParkingStation?where=sactive.eq.true`
    ),
  ];
  const findIn = (list: CatalogDatasetSummary[], query: Query) =>
    findCatalogDatasetForRoute(list, 'mobility', path, query)?.id;

  it('matches a path without a fixed where and keeps the user where', () => {
    expect(findIn(plain, { where: 'sactive.eq.true' })).toBe(
      'parking.inventory'
    );
    expect(findIn(plain, { where: 'sactive.eq.true', limit: '10' })).toBe(
      'parking.inventory'
    );
  });

  it('keeps a user where beside the unfiltered dataset when others fix one', () => {
    expect(findIn(fixing, { where: 'sorigin.eq.FAMAS' })).toBe(
      'parking.inventory'
    );
  });

  it('selects the dataset whose fixed where the route repeats', () => {
    expect(findIn(fixing, { where: 'sactive.eq.true' })).toBe('parking.free');
    expect(findIn(fixing, { where: 'sactive.eq.true ' })).toBe('parking.free');
  });

  it('matches nothing for a where in another letter case', () => {
    expect(findIn(fixing, { Where: 'sactive.eq.true' })).toBeUndefined();
  });
});

describe('legacy compatibility helpers', () => {
  it.each([
    ["in(TagIds.[], 'lifts')", "in(TagIds.[],'lifts')"],
    ['  and( a , b )  ', 'and(a,b)'],
    ["eq(Title,'a  b')", "eq(Title,'a  b')"],
    ["eq(Title, 'a, b' )", "eq(Title,'a, b')"],
    ["eq(Title, 'it\\'s  x' )", "eq(Title,'it\\'s  x')"],
    ["eq(Title,'open", "eq(Title,'open"],
  ])('normalizes %s', (value, expected) => {
    expect(normalizeFilter(value)).toBe(expected);
  });

  it('compares plain values exactly and filter values by meaning', () => {
    expect(sameQueryValue('a b', 'a  b')).toBe(false);
    expect(sameQueryValue('eq(a, b)', 'eq(a,b)')).toBe(false);
    expect(sameQueryValue('eq(a, b)', 'eq(a,b)', true)).toBe(true);
    expect(sameQueryValue(['x', 'y'], ['y', 'x'])).toBe(true);
  });
});
