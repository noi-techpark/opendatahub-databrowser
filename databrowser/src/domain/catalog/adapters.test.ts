// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  adapterForDomain,
  adapterForStandard,
  formatBbox,
  parseBbox,
} from './adapters';

const bbox = parseBbox('11.2,46.4,11.4,46.6')!;

describe('content adapter area filter', () => {
  const adapter = adapterForStandard('opendatahub-content')!;

  it('turns the bbox into a closed WKT polygon in lon lat order', () => {
    expect(adapter.applyArea({}, bbox)).toEqual({
      polygon: 'POLYGON((11.2 46.4,11.4 46.4,11.4 46.6,11.2 46.6,11.2 46.4))',
    });
  });

  it('keeps the fixed filters of the distribution', () => {
    expect(adapter.applyArea({ tagfilter: 'museums' }, bbox)).toMatchObject({
      tagfilter: 'museums',
    });
  });
});

describe('timeseries adapter area filter', () => {
  const adapter = adapterForStandard('opendatahub-timeseries')!;

  it('turns the bbox into a bounding box inside expression', () => {
    expect(adapter.applyArea({}, bbox)).toEqual({
      where: 'scoordinate.bbi.(11.2,46.4,11.4,46.6)',
    });
  });

  it('combines with an existing where filter', () => {
    expect(
      adapter.applyArea({ where: 'and(sorigin.eq."FBK")' }, bbox).where
    ).toBe('and(and(sorigin.eq."FBK"),scoordinate.bbi.(11.2,46.4,11.4,46.6))');
  });
});

describe('adapter lookup', () => {
  it('picks by standard and by domain', () => {
    expect(adapterForStandard('opendatahub-timeseries')?.domain).toBe(
      'mobility'
    );
    expect(adapterForDomain('tourism')?.standard).toBe('opendatahub-content');
    expect(adapterForStandard('gtfs')).toBeUndefined();
  });
});

describe('parseBbox', () => {
  it('parses four decimal degrees', () => {
    expect(parseBbox('-10.5, 40, 12.25, 47')).toEqual([-10.5, 40, 12.25, 47]);
  });

  it.each([
    undefined,
    '',
    '1,2,3',
    '1,2,3,4,5',
    'a,b,c,d',
    '1,2,,4',
    '190,0,200,10',
    '0,50,10,40',
    '0,-91,10,0',
  ])('rejects %s', (value) => {
    expect(parseBbox(value)).toBeUndefined();
  });

  it('formats without floating point noise', () => {
    expect(formatBbox([11.2, 46.4, 11.400000001, 46.6])).toBe(
      '11.2,46.4,11.4,46.6'
    );
  });
});
