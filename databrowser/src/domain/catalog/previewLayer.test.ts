// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import { tileSource } from './previewLayer';

const preview = {
  tiles:
    'http://catalog.localhost:8800/tiles/layer/parking-stations.inventory/{z}/{x}/{y}.pbf?enableclustering=true',
  layers: ['stations'],
  minzoom: 4,
  maxzoom: 16,
};

it('turns a preview into a tile source the server clusters', () => {
  expect(tileSource(preview)).toMatchObject({
    type: 'tiles',
    url: preview.tiles,
    layers: ['stations'],
    minzoom: 4,
    maxzoom: 16,
    serverClustering: true,
  });
});

it('keys the records of a preview by their own id', () => {
  expect(tileSource(preview).recordIdProperty).toBe('id');
});
