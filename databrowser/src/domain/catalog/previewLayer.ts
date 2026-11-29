// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapTilesSource } from 'opendatahub-vue-design/map';
import type { CatalogPreview } from './types';

// geo-api clusters the points of a preview itself, so the map asks it for
// clusters instead of clustering in the browser. Its feature ids may carry a
// suffix (`<id>/track/1`); the record's own id is the `id` of the feature's
// data, so the map keys records by it, as links and record pages do
export const tileSource = (
  preview: CatalogPreview,
  url = preview.tiles
): MapTilesSource => ({
  type: 'tiles',
  url,
  layers: preview.layers,
  minzoom: preview.minzoom,
  maxzoom: preview.maxzoom,
  serverClustering: true,
  recordIdProperty: 'id',
});
