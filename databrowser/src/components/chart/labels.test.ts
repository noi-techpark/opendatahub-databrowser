// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createI18n } from 'vue-i18n';
import { describe, expect, it } from 'vitest';
import en from '@/locales/en.json';
import {
  chartState,
  formatTick,
  formatValue,
  legendText,
  summarize,
  Translate,
} from './labels';
import type { NumberSeries, StringSeries } from './types';

const occupancy: NumberSeries = {
  key: 'ParkingStation~103~occupied~300',
  kind: 'number',
  label: 'Occupancy',
  detail: 'Parking Via Industriale',
  unit: '%',
  period: 300,
  points: [
    { t: 0, value: 41 },
    { t: 300_000, value: 12.345 },
    { t: 600_000, value: 77 },
  ],
};

const level: StringSeries = {
  key: 'ParkingStation~103~level~1800',
  kind: 'string',
  label: 'Estimated occupancy level',
  period: 1800,
  points: [
    { t: 0, value: 'MEDIUM' },
    { t: 1_800_000, value: 'LOW' },
    { t: 3_600_000, value: 'MEDIUM' },
  ],
};

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } });
const t: Translate = (key, named) => i18n.global.t(key, named);

describe('legendText', () => {
  it('reads label, detail and the unit', () => {
    expect(legendText(occupancy, t)).toEqual({
      label: 'Occupancy',
      detail: 'Parking Via Industriale',
      unit: '%',
      name: 'Occupancy · Parking Via Industriale',
      title: 'Occupancy · Parking Via Industriale, in %',
    });
  });

  it('names an empty unit and marks a forecast', () => {
    expect(
      legendText(
        { ...occupancy, unit: '', forecast: true, detail: undefined },
        t
      )
    ).toEqual({
      label: 'Occupancy (forecast)',
      detail: undefined,
      unit: 'value',
      name: 'Occupancy (forecast)',
      title: 'Occupancy (forecast), in value',
    });
  });

  it('gives a text series no unit', () => {
    expect(legendText(level, t)).toMatchObject({
      unit: undefined,
      title: 'Estimated occupancy level',
    });
  });
});

describe('formatValue', () => {
  it('rounds to two decimals and adds the unit', () => {
    expect(formatValue(12.345, '%', 'en')).toBe('12.35 %');
    expect(formatValue(1234, '', 'en')).toBe('1,234');
  });
});

describe('formatTick', () => {
  it('shows as many decimals as the step', () => {
    expect(formatTick(1.5, 0.5, 'en')).toBe('1.5');
    expect(formatTick(2, 0.5, 'en')).toBe('2');
    expect(formatTick(0.25, 0.05, 'en')).toBe('0.25');
    expect(formatTick(2000, 500, 'en')).toBe('2,000');
  });
});

describe('chartState', () => {
  const range = { from: 0, to: 600_000 };

  it('shows an error first', () => {
    expect(
      chartState({ series: [occupancy], range, loading: true, error: 'x' })
    ).toBe('error');
  });

  it('says when there is no series', () => {
    expect(chartState({ series: [], range, loading: true })).toBe('no-series');
  });

  it('keeps drawing values while the next ones load', () => {
    expect(chartState({ series: [occupancy], range, loading: true })).toBe(
      'ready'
    );
  });

  it('is loading or empty without values in the range', () => {
    const later = { from: 10_000_000, to: 20_000_000 };
    expect(
      chartState({ series: [occupancy], range: later, loading: true })
    ).toBe('loading');
    expect(
      chartState({ series: [occupancy], range: later, loading: false })
    ).toBe('empty');
  });
});

describe('summarize', () => {
  it('gives count, minimum, maximum and latest of a number series', () => {
    expect(summarize(occupancy, { from: 0, to: 600_000 })).toEqual({
      kind: 'number',
      count: 3,
      min: 12.345,
      max: 77,
      latest: { t: 600_000, value: 77 },
    });
  });

  it('gives the distinct states of a text series', () => {
    expect(summarize(level, { from: 0, to: 3_600_000 })).toMatchObject({
      kind: 'string',
      count: 3,
      values: ['LOW', 'MEDIUM'],
    });
  });

  it('is undefined without values in the range', () => {
    expect(summarize(level, { from: 5e6, to: 6e6 })).toBeUndefined();
  });
});
