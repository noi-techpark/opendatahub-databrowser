// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { decodePicker, encodePicker, PickerState } from './pickerUrlState';

describe('picker URL state', () => {
  it('is closed without tb=add', () => {
    expect(decodePicker({})).toBeUndefined();
    expect(decodePicker({ tb: 'filters', 'a.q': 'Walther' })).toBeUndefined();
    expect(encodePicker(undefined)).toEqual({});
  });

  it.each<PickerState>([
    { activeOnly: false, target: 'auto', offset: 0 },
    {
      distribution: 'parking-stations.sbb.timeseries',
      q: 'Via Industriale',
      activeOnly: true,
      target: { panel: 'b' },
      offset: 50,
    },
    {
      distribution: 'air-quality.province-bolzano.timeseries',
      activeOnly: false,
      target: 'new',
      offset: 0,
    },
  ])('reads back what it writes: %o', (picker) => {
    expect(decodePicker(encodePicker(picker))).toEqual(picker);
  });

  it('reads the first of repeated keys and drops empty ones', () => {
    expect(
      decodePicker({
        tb: ['add', 'x'],
        'a.q': '',
        'a.d': ['a', 'b'],
        'a.o': '-5',
      })
    ).toEqual({
      distribution: 'a',
      activeOnly: false,
      target: 'auto',
      offset: 0,
    });
  });
});
