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
    expect(toPlaced(info, 'e-charging-stations.bfe.timeseries')).toEqual({
      key: `e-charging-stations.bfe.timeseries@${info.key}`,
      catalogDataset: 'e-charging-stations.bfe.timeseries',
      kind: 'number',
      unit: '',
    });
  });

  it('knows no kind before the latest value is read', () => {
    const info = seriesInfo(plugs.ref);
    expect(info.kind).toBeUndefined();
    expect(info.label).toBe('echarging-plugs-state');
    expect(
      toPlaced(info, 'e-charging-stations.bfe.timeseries')
    ).toBeUndefined();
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

  it('places the drawable keys in order as series of the dataset that holds each station, reading each unknown station once', async () => {
    const reads: string[] = [];
    const holders: Record<string, string> = {
      EC1: 'e-charging-stations.bfe.timeseries',
      '103': 'parking-stations.sbb.timeseries',
    };
    const placed = await placedSeriesOf(
      [
        `${plugs.key}~plugs.1.status`,
        occupied.key,
        plugs.key,
        `${plugs.key}~plugs.1.power`,
        'not a key',
        'ParkingStation~999~free~300',
      ],
      new Map([[occupied.key, occupied]]),
      async (scode) => {
        reads.push(scode);
        return scode === 'EC1' ? [plugs] : [];
      },
      (scode) => holders[scode]
    );
    expect(reads).toEqual(['EC1', '999']);
    const bfe = 'e-charging-stations.bfe.timeseries';
    const sbb = 'parking-stations.sbb.timeseries';
    expect(placed).toEqual([
      {
        key: `${bfe}@${plugs.key}~plugs.1.status`,
        catalogDataset: bfe,
        kind: 'string',
        unit: '',
      },
      {
        key: `${sbb}@${occupied.key}`,
        catalogDataset: sbb,
        kind: 'number',
        unit: 'spaces',
      },
      {
        key: `${bfe}@${plugs.key}~plugs.1.power`,
        catalogDataset: bfe,
        kind: 'number',
        unit: '',
      },
    ]);
  });
});
