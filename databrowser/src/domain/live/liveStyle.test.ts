// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapLayerFeature } from '@odh/design-system/map';
import { describe, expect, it } from 'vitest';
import { liveFeatureStyle, staleAfterMs } from './liveStyle';

const feature = (properties: Record<string, unknown>): MapLayerFeature => ({
  layerId: 'l',
  id: 'v',
  title: '421',
  properties,
  geometry: { type: 'Point', coordinates: [11, 46] },
});

const now = Date.parse('2026-11-25T12:00:00Z');

describe('liveFeatureStyle', () => {
  const style = liveFeatureStyle({ now: () => now });

  it('labels a vehicle with its title and points it along its bearing', () => {
    expect(style(feature({ bearing: 45 }))).toEqual({
      label: '421',
      bearing: 45,
    });
  });

  it('takes the label from the route when the route is known', () => {
    const named = liveFeatureStyle({
      now: () => now,
      routeName: (id) => (id === 'r1' ? 'Line 1' : undefined),
    });
    expect(named(feature({ route_id: 'r1' }))?.label).toBe('Line 1');
    expect(named(feature({ route_id: 'r2' }))?.label).toBe('421');
  });

  it('dims a vehicle the feed stopped reporting, as seconds or as a date', () => {
    const old = (now - staleAfterMs - 1000) / 1000;
    expect(style(feature({ timestamp: old }))?.state).toBe('stale');
    expect(style(feature({ recorded_at: '2026-11-25T11:50:00Z' }))?.state).toBe(
      'stale'
    );
  });

  it('leaves a recent vehicle, and one with no time, as it is', () => {
    expect(
      style(feature({ timestamp: now / 1000 - 30 }))?.state
    ).toBeUndefined();
    expect(style(feature({}))?.state).toBeUndefined();
  });
});
