// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { baseRef, parseSeriesKey, seriesKey, SeriesRef } from './seriesKey';

const refs: SeriesRef[] = [
  { stype: 'ParkingStation', scode: '113', tname: 'free', mperiod: 300 },
  {
    stype: 'EChargingStation',
    scode: 'EC1000',
    tname: 'echarging-plugs-state',
    mperiod: 120,
    leaf: 'plugs.1.status',
  },
  { stype: 'ParkingStation', scode: 'SBB:03413', tname: 'free', mperiod: 1800 },
  { stype: 'ParkingStation', scode: 'SBB:<nil>', tname: 'free', mperiod: 1800 },
  {
    stype: 'Odd Type',
    scode: 'a~b,c/d',
    tname: 'name with space % / : ~ , and ünï',
    mperiod: 1,
    leaf: 'hourly.2.value',
  },
];

describe('seriesKey', () => {
  it('writes plain names as they are', () => {
    expect(seriesKey(refs[0])).toBe('ParkingStation~113~free~300');
    expect(seriesKey(refs[1])).toBe(
      'EChargingStation~EC1000~echarging-plugs-state~120~plugs.1.status'
    );
  });

  it('keeps the separators out of encoded names', () => {
    const key = seriesKey(refs[4]);
    expect(key.split('~')).toHaveLength(5);
    expect(key).not.toMatch(/[\s,/:]/);
  });

  it.each(refs)('round-trips %j', (ref) => {
    expect(parseSeriesKey(seriesKey(ref))).toEqual(ref);
  });

  it('round-trips a name that looks like an encoded one', () => {
    const ref = { stype: 's', scode: 'c', tname: '%7E%2F', mperiod: 60 };
    expect(parseSeriesKey(seriesKey(ref))).toEqual(ref);
  });
});

describe('parseSeriesKey', () => {
  it.each([
    '',
    'a~b~c',
    'a~b~c~d',
    'a~b~c~0',
    'a~b~c~-5',
    'a~b~c~1.5',
    'a~b~c~1e3',
    'a~b~c~0x10',
    'a~b~c~+5',
    'a~b~c~%2030',
    'a~b~c~99999999999999999999',
    'a~b~c~',
    '~b~c~60',
    'a~b~c~60~',
    'a~b~c~60~d~e',
    'a~b~%E0%A4%A~60',
    'a~b~c~60~a%2Cb',
    'a~b~c~60~a%20b',
    'a~b~c~60~%C3%BCn%C3%AF',
    'a~b~c~60~a..b',
    'a~b~c~60~.a',
    'a~b~c~60~a.',
  ])('refuses %j', (key) => {
    expect(parseSeriesKey(key)).toBeUndefined();
  });
});

describe('baseRef', () => {
  it('drops the leaf', () => {
    expect(baseRef(refs[1])).toEqual({
      stype: 'EChargingStation',
      scode: 'EC1000',
      tname: 'echarging-plugs-state',
      mperiod: 120,
    });
    expect('leaf' in baseRef(refs[1])).toBe(false);
  });
});
