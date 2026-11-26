// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DatasetQuery } from '../config/types';
import { computeApiFullUrl } from './apiLocation';

const query = (
  raw: DatasetQuery['raw'],
  fixed?: DatasetQuery['fixed']
): DatasetQuery => ({
  raw,
  stringified: {},
  default: {},
  fixed,
});

// The tourism base URL comes from the environment, compare the rest
// The host of the tourism API comes from the environment
const afterHost = (url: string | undefined) =>
  decodeURIComponent(url ?? '').replace(/^https?:\/\/[^/]+/, '');

describe('computeApiFullUrl with catalog parameters', () => {
  it('never sends the distribution id', () => {
    const url = computeApiFullUrl(
      'tourism',
      ['v1', 'ODHActivityPoi'],
      undefined,
      query({ tagfilter: 'museums', distributionId: 'museums.pois' })
    );
    expect(afterHost(url)).toBe('/v1/ODHActivityPoi?tagfilter=museums');
  });

  it('never sends the selection of a station detail series table', () => {
    const url = computeApiFullUrl(
      'mobility',
      ['v2', 'flat', 'ParkingStation'],
      '105',
      query({ language: 'en', sel: 'a~b~c~1', ex: 'a~b~d~1' })
    );
    expect(decodeURIComponent(url!)).toBe(
      'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/*/latest?language=en&where=and(scode.eq."105")'
    );
  });

  it('sends the same keys to the content API', () => {
    const url = computeApiFullUrl(
      'tourism',
      ['v1', 'ODHActivityPoi'],
      undefined,
      query({ sel: 'a', ex: 'b' })
    );
    expect(afterHost(url)).toBe('/v1/ODHActivityPoi?sel=a&ex=b');
  });

  it('turns the area of a content table into a polygon filter', () => {
    const url = computeApiFullUrl(
      'tourism',
      ['v1', 'ODHActivityPoi'],
      undefined,
      query({ bbox: '11.2,46.4,11.4,46.6' })
    );
    expect(decodeURIComponent(url!.replaceAll('+', ' '))).toContain(
      'polygon=POLYGON((11.2 46.4,11.4 46.4,11.4 46.6,11.2 46.6,11.2 46.4))'
    );
    expect(url).not.toContain('bbox');
  });

  it('turns the area of a timeseries table into a where filter', () => {
    const url = computeApiFullUrl(
      'mobility',
      ['v2', 'flat', 'ParkingStation'],
      undefined,
      query({ bbox: '11.2,46.4,11.4,46.6', distributionId: 'p.inventory' })
    );
    expect(decodeURIComponent(url!)).toBe(
      'https://mobility.api.opendatahub.com/v2/flat/ParkingStation?where=scoordinate.bbi.(11.2,46.4,11.4,46.6)'
    );
  });

  it('does not filter a single record by area', () => {
    const url = computeApiFullUrl(
      'tourism',
      ['v1', 'ODHActivityPoi'],
      'abc',
      query({ bbox: '11.2,46.4,11.4,46.6' })
    );
    expect(afterHost(url)).toBe('/v1/ODHActivityPoi/abc?');
  });

  it('ignores an area that is not a bounding box', () => {
    const url = computeApiFullUrl(
      'tourism',
      ['v1', 'ODHActivityPoi'],
      undefined,
      query({ bbox: 'nonsense' })
    );
    expect(url).not.toContain('polygon');
  });
});

describe('computeApiFullUrl with the fixed query of a distribution', () => {
  const tourism = (raw: DatasetQuery['raw'], id?: string) =>
    afterHost(
      computeApiFullUrl(
        'tourism',
        ['v1', 'ODHActivityPoi'],
        id,
        query(raw, { tagfilter: 'museums' })
      )
    );

  it('sends the fixed query next to the user query, in the native format', () => {
    expect(tourism({ pagenumber: '2', pagesize: '50' })).toBe(
      '/v1/ODHActivityPoi?pagenumber=2&pagesize=50&tagfilter=museums'
    );
  });

  it('keeps the fixed tagfilter when the user query sets another one', () => {
    expect(tourism({ tagfilter: 'hiking' })).toBe(
      '/v1/ODHActivityPoi?tagfilter=museums'
    );
  });

  it('combines a user rawfilter with a fixed one', () => {
    const url = decodeURIComponent(
      computeApiFullUrl(
        'tourism',
        ['v1', 'ODHActivityPoi'],
        undefined,
        query({ rawfilter: 'eq(Active,true)' }, { rawfilter: 'in(A,B)' })
      ) ?? ''
    );
    expect(url).toContain('rawfilter=and(in(A,B),eq(Active,true))');
  });

  it('combines a user where with a fixed one on a timeseries table', () => {
    const url = decodeURIComponent(
      computeApiFullUrl(
        'mobility',
        ['v2', 'flat', 'Station'],
        undefined,
        query({ where: 'sactive.eq.true' }, { where: 'sorigin.eq."A22"' })
      ) ?? ''
    );
    expect(url).toContain('where=and(sorigin.eq."A22",sactive.eq.true)');
  });

  it('applies the area on top of the combined timeseries where', () => {
    const url = decodeURIComponent(
      computeApiFullUrl(
        'mobility',
        ['v2', 'flat', 'Station'],
        undefined,
        query(
          { bbox: '11.2,46.4,11.4,46.6', where: 'b.eq.1' },
          { where: 'a.eq.1' }
        )
      ) ?? ''
    );
    expect(url).toContain(
      'where=and(and(a.eq.1,b.eq.1),scoordinate.bbi.(11.2,46.4,11.4,46.6))'
    );
  });

  it('does not filter a single record by the fixed query', () => {
    expect(tourism({}, 'abc')).toBe('/v1/ODHActivityPoi/abc?');
  });
});
