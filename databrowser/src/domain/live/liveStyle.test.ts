// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapLayerFeature } from 'opendatahub-vue-design/map';
import { describe, expect, it } from 'vitest';
import { liveFeatureStyle, staleAfterMs } from './liveStyle';

const feature = (
  properties: Record<string, unknown>,
  title = '421'
): MapLayerFeature => ({
  layerId: 'l',
  id: 'v',
  title,
  properties,
  geometry: { type: 'Point', coordinates: [11, 46] },
});

const now = Date.parse('2026-11-25T12:00:00Z');

describe('liveFeatureStyle', () => {
  const style = liveFeatureStyle({ now: () => now });

  it('labels a vehicle with the name its list row shows and points it along its bearing', () => {
    expect(
      style(feature({ vehicle_label: '10A', bearing: 45 }, '10A'))
    ).toEqual({ label: '10A', bearing: 45 });
  });

  it('labels a vehicle by its title whatever the feed calls it, however long', () => {
    expect(style(feature({ route_id: '201' }, '3521'))?.label).toBe('3521');
    expect(style(feature({}, 'urn:parking:skidata:83ccde88-5b41'))?.label).toBe(
      'urn:parking:skidata:83ccde88-5b41'
    );
  });

  it('leaves a feature with no title unlabelled', () => {
    expect(style(feature({ vehicle_label: 'N35' }, ''))?.label).toBeUndefined();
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
