// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  HistoryRow,
  LatestRow,
  parseApiTime,
  parseHistoryRows,
  toSeriesSummary,
} from './rows';

// Trimmed from the live mobility API
const free: LatestRow & { stype: string } = {
  _timestamp: '2026-11-26 16:25:00.000+0000',
  tdescription: 'free',
  tname: 'free',
  ttype: 'Instantaneous',
  tunit: '',
  mperiod: 300,
  mvalidtime: '2026-11-26 16:25:00.000+0000',
  mvalue: 154,
  sactive: true,
  savailable: true,
  scode: '103',
  scoordinate: { srid: 4326, x: 11.355115, y: 46.497805 },
  sname: 'P03 - Piazza Walther',
  sorigin: 'FAMAS',
  stype: 'ParkingStation',
};

describe('parseApiTime', () => {
  it('reads the API format as UTC', () => {
    expect(parseApiTime('2026-11-25 00:05:00.000+0000')).toBe(
      Date.UTC(2026, 10, 25, 0, 5)
    );
    expect(parseApiTime('2026-11-25 01:05:00.000+0100')).toBe(
      Date.UTC(2026, 10, 25, 0, 5)
    );
    expect(parseApiTime('2026-11-25T00:05:00Z')).toBe(
      Date.UTC(2026, 10, 25, 0, 5)
    );
  });

  it('refuses a time without a zone, a date alone and broken text', () => {
    expect(parseApiTime('2026-11-25 00:05:00.000')).toBeUndefined();
    expect(parseApiTime('2026-11-25T00:05:00')).toBeUndefined();
    expect(parseApiTime('2026-11-25')).toBeUndefined();
    expect(parseApiTime('2026-13-45 00:05:00.000+0000')).toBeUndefined();
  });

  it('is undefined for empty or broken text', () => {
    expect(parseApiTime(undefined)).toBeUndefined();
    expect(parseApiTime('')).toBeUndefined();
    expect(parseApiTime('yesterday')).toBeUndefined();
  });
});

describe('toSeriesSummary', () => {
  it('describes a number series', () => {
    expect(toSeriesSummary(free)).toMatchObject({
      key: 'ParkingStation~103~free~300',
      ref: {
        stype: 'ParkingStation',
        scode: '103',
        tname: 'free',
        mperiod: 300,
      },
      stationName: 'P03 - Piazza Walther',
      coordinate: { x: 11.355115, y: 46.497805 },
      kind: 'number',
      value: 154,
      forecast: false,
      validTime: Date.UTC(2026, 10, 26, 16, 25),
    });
  });

  it('flags a forecast and reads text and JSON values', () => {
    const forecast = toSeriesSummary({
      ...free,
      tname: 'parking-forecast-30',
      ttype: 'Forecast',
      mvalidtime: '2026-11-27 08:00:00.000+0000',
    });
    expect(forecast.forecast).toBe(true);
    expect(
      toSeriesSummary({ ...free, tname: 'predictedForecastedOccupancy' })
        .forecast
    ).toBe(false);
    expect(toSeriesSummary({ ...free, mvalue: 'LOW' }).kind).toBe('string');
    expect(toSeriesSummary({ ...free, mvalue: { predictions: [] } }).kind).toBe(
      'json'
    );
  });

  it('copes with missing fields', () => {
    const summary = toSeriesSummary({
      stype: 'S',
      scode: 'x',
      tname: 't',
      mperiod: 60,
      scoordinate: null,
    });
    expect(summary.coordinate).toBeUndefined();
    expect(summary.kind).toBeUndefined();
    expect(summary.unit).toBe('');
  });
});

describe('parseHistoryRows', () => {
  it('reads numbers in time order', () => {
    const rows: HistoryRow[] = [
      { mvalidtime: '2026-11-25 00:05:00.000+0000', mvalue: 361 },
      { mvalidtime: '2026-11-25 00:00:00.000+0000', mvalue: 363 },
    ];
    expect(parseHistoryRows(rows)).toEqual([
      { t: Date.UTC(2026, 10, 25, 0, 0), value: 363 },
      { t: Date.UTC(2026, 10, 25, 0, 5), value: 361 },
    ]);
  });

  it('reads flattened leaf keys and skips rows without the path', () => {
    const rows: HistoryRow[] = [
      {
        mvalidtime: '2026-11-25 00:00:00.000+0000',
        'mvalue.predictions.0.dayOfWeek': 'MONDAY',
      },
      { mvalidtime: '2026-11-25 00:05:00.000+0000' },
      {
        mvalidtime: '2026-11-25 00:10:00.000+0000',
        'mvalue.predictions.0.dayOfWeek': 'TUESDAY',
      },
    ];
    expect(parseHistoryRows(rows, 'predictions.0.dayOfWeek')).toEqual([
      { t: Date.UTC(2026, 10, 25, 0, 0), value: 'MONDAY' },
      { t: Date.UTC(2026, 10, 25, 0, 10), value: 'TUESDAY' },
    ]);
  });

  it('keeps booleans as text and drops objects, nulls and rows without a time', () => {
    const rows: HistoryRow[] = [
      { mvalidtime: '2026-11-25 00:00:00.000+0000', mvalue: true },
      { mvalidtime: '2026-11-25 00:05:00.000+0000', mvalue: { a: 1 } },
      { mvalidtime: '2026-11-25 00:10:00.000+0000', mvalue: null },
      { mvalue: 3 },
    ];
    expect(parseHistoryRows(rows)).toEqual([
      { t: Date.UTC(2026, 10, 25, 0, 0), value: 'true' },
    ]);
  });
});
