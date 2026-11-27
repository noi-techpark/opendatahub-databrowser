// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { recorded } from '../__fixtures__/transitGraphHttp';
import type { ServiceDatesLens } from '../api/types';
import { serviceMonths } from './serviceMonths';

const lens = recorded<ServiceDatesLens>('service-dates');

describe('the month grids of a service', () => {
  const months = serviceMonths(lens);

  it('run from the first to the last date it runs or is removed', () => {
    expect(months.map((m) => m.key)).toEqual([
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
    ]);
  });

  it('start each month on its weekday, Monday first', () => {
    expect(months[0].offset).toBe(0);
    expect(months[1].offset).toBe(3);
  });

  it('mark the days it runs and the days calendar dates remove', () => {
    const december = months[0].days;
    expect(december.find((d) => d.iso === '2025-12-18')).toMatchObject({
      runs: true,
      removed: false,
    });
    expect(december.find((d) => d.iso === '2025-12-25')).toMatchObject({
      runs: false,
      removed: true,
    });
  });

  it('are none for a service without dates', () => {
    expect(serviceMonths({ ...lens, dates: [], removed: [] })).toEqual([]);
  });
});
