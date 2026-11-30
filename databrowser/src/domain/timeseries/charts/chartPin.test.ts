// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { resolvePreset } from '../ranges';
import { seriesInfo } from '../seriesInfo';
import { chartPinPayload, pinRange, pinSeries } from './chartPin';

const NOW = Date.UTC(2026, 10, 26, 12);

const info = (leaf?: string) =>
  seriesInfo({
    stype: 'ParkingStation',
    scode: '105',
    tname: 'occupied',
    mperiod: 300,
    leaf,
  });

describe('pinSeries', () => {
  it('addresses a series by distribution, station type, station, data type and period', () => {
    expect(pinSeries(info(), 'parking-stations.sbb.timeseries')).toEqual({
      distribution: 'parking-stations.sbb.timeseries',
      stationType: 'ParkingStation',
      station: '105',
      dataType: 'occupied',
      period: 300,
    });
  });

  it('leaves out a series without a distribution and a leaf of a JSON series', () => {
    expect(pinSeries(info(), undefined)).toBeUndefined();
    expect(pinSeries(info('plugs.1'), 'a.b')).toBeUndefined();
  });
});

describe('pinRange', () => {
  it.each(['24h', '3d', '5d'] as const)('keeps the preset %s', (id) => {
    expect(pinRange({ kind: 'preset', id }, resolvePreset(id, NOW))).toEqual({
      preset: id,
    });
  });

  it('pins a preset the console does not know as its two moments', () => {
    expect(
      pinRange(
        { kind: 'preset', id: 'around24h' },
        resolvePreset('around24h', NOW)
      )
    ).toEqual({
      from: '2026-11-25T12:00:00.000Z',
      to: '2026-11-27T12:00:00.000Z',
    });
  });

  it('pins a custom range as its two moments', () => {
    const range = { from: Date.UTC(2026, 0, 1), to: Date.UTC(2026, 0, 2) };
    expect(pinRange({ kind: 'custom', ...range }, range)).toEqual({
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-01-02T00:00:00.000Z',
    });
  });
});

describe('chartPinPayload', () => {
  const series = [pinSeries(info(), 'a.b')!];
  const selection = { kind: 'preset', id: '24h' } as const;
  const range = resolvePreset('24h', NOW);

  it('is the title, the range and the series', () => {
    expect(
      chartPinPayload(
        { series, labels: ['occupied', 'free'] },
        selection,
        range
      )
    ).toEqual({
      title: 'occupied, free',
      range: { preset: '24h' },
      series,
    });
  });

  it('shortens a long title and omits an empty one', () => {
    const long = chartPinPayload(
      { series, labels: ['x'.repeat(200)] },
      selection,
      range
    );
    expect(long?.title).toHaveLength(80);
    expect(long?.title?.endsWith('…')).toBe(true);
    expect(
      chartPinPayload({ series, labels: [] }, selection, range)
    ).not.toHaveProperty('title');
  });

  it('is undefined when no series can be pinned', () => {
    expect(
      chartPinPayload({ series: [], labels: [] }, selection, range)
    ).toBeUndefined();
  });
});
