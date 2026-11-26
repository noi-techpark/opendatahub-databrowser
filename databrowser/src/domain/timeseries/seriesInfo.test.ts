// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { toSeriesSummary } from './rows';
import {
  periodParts,
  placedSeriesOf,
  seriesInfo,
  toPlaced,
} from './seriesInfo';

const plugs = toSeriesSummary({
  stype: 'EChargingStation',
  scode: 'EC1',
  sname: 'Piazza Walther',
  sactive: true,
  tname: 'echarging-plugs-state',
  tdescription: 'Plug states',
  tunit: 'plugs',
  mperiod: 120,
  mvalue: { plugs: { 1: { status: 'OCCUPIED', power: 22 } } },
  mvalidtime: '2026-11-25 11:46:00.000+0000',
});

describe('seriesInfo', () => {
  it('describes a series from its latest value', () => {
    expect(seriesInfo(plugs.ref, plugs)).toMatchObject({
      key: 'EChargingStation~EC1~echarging-plugs-state~120',
      label: 'Plug states',
      stationName: 'Piazza Walther',
      unit: 'plugs',
      kind: 'json',
    });
  });

  it('describes a leaf by its path, without a unit', () => {
    const info = seriesInfo({ ...plugs.ref, leaf: 'plugs.1.power' }, plugs);
    expect(info).toMatchObject({
      key: 'EChargingStation~EC1~echarging-plugs-state~120~plugs.1.power',
      label: 'Plug states › plugs.1.power',
      unit: '',
      kind: 'number',
      value: 22,
    });
    expect(toPlaced(info)).toEqual({ key: info.key, kind: 'number', unit: '' });
  });

  it('knows no kind before the latest value is read', () => {
    const info = seriesInfo(plugs.ref);
    expect(info.kind).toBeUndefined();
    expect(info.label).toBe('echarging-plugs-state');
    expect(toPlaced(info)).toBeUndefined();
  });
});

describe('periodParts', () => {
  it.each([
    [1, 1, 's'],
    [90, 90, 's'],
    [300, 5, 'min'],
    [3600, 1, 'h'],
    [5400, 90, 'min'],
    [86400, 1, 'd'],
  ])('says %i seconds as %i %s', (seconds, count, unit) => {
    expect(periodParts(seconds)).toEqual({ count, unit });
  });
});

describe('placedSeriesOf', () => {
  const occupied = toSeriesSummary({
    stype: 'ParkingStation',
    scode: '103',
    tname: 'occupied',
    tunit: 'spaces',
    mperiod: 300,
    mvalue: 12,
  });

  it('places the drawable keys in order and reads each unknown station once', async () => {
    const reads: string[] = [];
    const placed = await placedSeriesOf(
      [
        `${plugs.key}~plugs.1.status`,
        occupied.key,
        plugs.key,
        `${plugs.key}~plugs.1.power`,
        'not a key',
      ],
      new Map([[occupied.key, occupied]]),
      async (stype, scode) => {
        reads.push(`${stype}/${scode}`);
        return [plugs];
      }
    );
    expect(reads).toEqual(['EChargingStation/EC1']);
    expect(placed).toEqual([
      { key: `${plugs.key}~plugs.1.status`, kind: 'string', unit: '' },
      { key: occupied.key, kind: 'number', unit: 'spaces' },
      { key: `${plugs.key}~plugs.1.power`, kind: 'number', unit: '' },
    ]);
  });
});
