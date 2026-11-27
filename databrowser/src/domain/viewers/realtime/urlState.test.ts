// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { realtimeSchema } from './urlState';

describe('the realtime URL', () => {
  it('reads an address without keys as the live view of the feed', () => {
    expect(realtimeSchema.read('')).toMatchObject({
      tab: 'view',
      mode: 'list',
      pause: false,
      refresh: undefined,
      line: [],
      delay: undefined,
      active: false,
      sort: 'feed',
    });
  });

  it('keeps every choice of a shared view through a round trip', () => {
    const state = {
      ...realtimeSchema.defaults(),
      tab: 'feed' as const,
      mode: 'map' as const,
      pause: true,
      refresh: 'once' as const,
      sel: { layer: 'vehicles', id: '2110' },
      line: ['82-182-26a-2'],
      delay: 5,
      active: true,
      lang: 'lld',
      sort: 'delay' as const,
    };
    expect(realtimeSchema.read(realtimeSchema.write(state).toString())).toEqual(
      state
    );
  });

  it('drops a refresh it does not know', () => {
    expect(realtimeSchema.read('refresh=sometimes').refresh).toBeUndefined();
  });
});
