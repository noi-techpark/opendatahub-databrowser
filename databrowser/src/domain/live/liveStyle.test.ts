// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapLayerFeature } from 'opendatahub-vue-design/map';
import { describe, expect, it } from 'vitest';
import { liveLabel } from './liveLabel';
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

  it('labels a vehicle from its feed and points it along its bearing', () => {
    expect(style(feature({ vehicle_label: '10A', bearing: 45 }))).toEqual({
      label: '10A',
      bearing: 45,
    });
  });

  it.each([
    [
      'the GTFS-RT vehicle label',
      { vehicle_label: 'N35', route_id: 'r' },
      'N35',
    ],
    ['the GTFS-RT route without a label', { route_id: '201' }, '201'],
    ['a label written as a number', { vehicle_label: 136 }, '136'],
    [
      'the SIRI published line name',
      { published_line_name: '1868', line_ref: 'L' },
      '1868',
    ],
    ['the SIRI line without a published name', { line_ref: 'R2' }, 'R2'],
    [
      'nothing without those fields',
      { id: 'v', direction_name: 'Bolzano' },
      undefined,
    ],
    ['nothing for an empty label', { vehicle_label: '' }, undefined],
  ])('names a vehicle by %s', (_, properties, label) => {
    expect(liveLabel(properties)).toBe(label);
    expect(style(feature(properties))?.label).toBe(label);
  });

  it('never takes the title, which may be the vehicle id, as the label', () => {
    expect(style(feature({}))?.label).toBeUndefined();
  });

  it('draws a label of up to six characters and leaves a longer one to the card', () => {
    expect(style(feature({ vehicle_label: 'ABCDEF' }))?.label).toBe('ABCDEF');
    expect(style(feature({ route_id: '1-201-26a-5' }))?.label).toBeUndefined();
    expect(liveLabel({ route_id: '1-201-26a-5' })).toBe('1-201-26a-5');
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
