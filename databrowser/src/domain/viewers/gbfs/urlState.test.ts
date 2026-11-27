// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { gbfsSchema } from './urlState';

describe('the GBFS URL', () => {
  it('opens on the stations of the system', () => {
    expect(gbfsSchema.read('')).toMatchObject({
      tab: 'stations',
      mode: 'list',
      region: '',
      renting: false,
      feed: '',
    });
  });

  it('keeps every choice of a shared view through a round trip', () => {
    const state = {
      ...gbfsSchema.defaults(),
      tab: 'feed' as const,
      refresh: 'manual' as const,
      sel: { layer: 'stations', id: '135754129' },
      region: 'me',
      renting: true,
      feed: 'station_status',
    };
    expect(gbfsSchema.read(gbfsSchema.write(state).toString())).toEqual(state);
  });

  it('refuses a feed name that is not one', () => {
    expect(gbfsSchema.read('feed=../x').feed).toBe('');
  });
});
