// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import { filterOptions, type ComboboxOption } from './filterOptions';

const options: ComboboxOption[] = [
  {
    value: 'parking-stations.sbb.timeseries',
    label: 'Parking stations by SBB, timeseries',
    detail: 'parking-stations.sbb.timeseries',
  },
  {
    value: 'weather.timeseries',
    label: 'Weather',
    detail: 'weather.timeseries',
  },
  { value: 'x', label: 'Zürich' },
];

const values = (query: string) =>
  filterOptions(options, query).map((o) => o.value);

it('keeps every option for an empty query', () => {
  expect(values('  ')).toHaveLength(3);
});

it('matches the label and the detail, ignoring case and accents', () => {
  expect(values('sbb.time')).toEqual(['parking-stations.sbb.timeseries']);
  expect(values('WEATHER')).toEqual(['weather.timeseries']);
  expect(values('zurich')).toEqual(['x']);
});

it('matches nothing the options do not hold', () => {
  expect(values('netex')).toEqual([]);
});
