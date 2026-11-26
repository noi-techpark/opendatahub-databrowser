// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { previewLayer } from './previewLayer';
import type { Distribution } from './types';

const distribution = (enhancement: Distribution['enhancement']) =>
  ({ id: 'parking-stations.inventory', enhancement }) as Distribution;

const preview = {
  tiles:
    'http://catalog.localhost:8800/tiles/layer/parking-stations.inventory/{z}/{x}/{y}.pbf?enableclustering=true',
  layers: ['stations'],
  minzoom: 4,
  maxzoom: 16,
};

describe('previewLayer', () => {
  it('turns the preview into a tile layer the server clusters', () => {
    expect(
      previewLayer(distribution({ recordCount: 42, preview }), {
        title: 'Parking',
        color: 'map-kind-1',
      })
    ).toEqual({
      id: 'parking-stations.inventory',
      title: 'Parking',
      color: 'map-kind-1',
      initial: undefined,
      recordCount: 42,
      source: {
        type: 'tiles',
        url: preview.tiles,
        layers: ['stations'],
        minzoom: 4,
        maxzoom: 16,
        serverClustering: true,
      },
    });
  });

  it('gives no layer for a distribution without a preview', () => {
    expect(
      previewLayer(distribution({ recordCount: 3 }), { title: 'Live' })
    ).toBeUndefined();
  });
});
