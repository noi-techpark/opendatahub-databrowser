// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { activeFilter, geometryLayers, layerIdsOf } from './layers';
import { parsePinImageId, pinColor, pinImageId, pinState } from './pins';

describe('pin images', () => {
  it('round-trips the spec through the image id, letters with separators included', () => {
    const spec = {
      color: 'hsl(-180, 100%, 75%)',
      letter: '|',
      state: 'dim',
    } as const;
    expect(parsePinImageId(pinImageId(spec))).toEqual(spec);
  });

  it('ignores ids that are not pins', () => {
    expect(parsePinImageId('airport-15')).toBeUndefined();
    expect(parsePinImageId('pin|odd|red|A')).toBeUndefined();
  });

  it('greys the pins of other collections once something is active', () => {
    expect(pinState(undefined, 'a')).toBe('normal');
    expect(pinState('a', 'a')).toBe('normal');
    expect(pinState('a', 'b')).toBe('dim');
    expect(pinColor({ color: 'red', letter: 'A', state: 'dim' })).toBe(
      '#d2d2d2'
    );
    expect(pinColor({ color: 'red', letter: 'A', state: 'active' })).toBe(
      'red'
    );
  });
});

describe('geometry layers', () => {
  const layers = geometryLayers('src', 'points', 'red', 'P');

  it('draws points as symbol layers, with an extra one for the active pin', () => {
    const symbols = layers.filter((layer) => layer.type === 'symbol');
    expect(symbols.map((layer) => layer.id)).toEqual([
      'src|points|pins',
      'src|points|pins-active',
    ]);
    const ids = { points: [], actives: [], shapes: [] } as {
      points: string[];
      actives: string[];
      shapes: string[];
    };
    layerIdsOf(layers, ids);
    expect(ids.points).toEqual(['src|points|pins']);
    expect(ids.actives).toEqual(['src|points|pins-active']);
    expect(ids.shapes).toHaveLength(3);
  });

  it('shows the count of clusters and 1 for single points', () => {
    const pins = layers.find((layer) => layer.id === 'src|points|pins');
    expect(JSON.stringify(pins?.layout)).toContain('"count"');
  });

  it('filters the active pin by tile id', () => {
    expect(JSON.stringify(activeFilter('7'))).toContain('"7"');
  });
});
