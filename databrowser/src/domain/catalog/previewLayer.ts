// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapLayerSpec } from '@odh/design-system/map';
import type { Distribution } from './types';

// geo-api clusters the points of a preview itself, so the map asks it for
// clusters instead of clustering in the browser
export const previewLayer = (
  distribution: Distribution,
  look: { title: string; color?: string; initial?: string }
): MapLayerSpec | undefined => {
  const preview = distribution.enhancement?.preview;
  if (preview == null) {
    return undefined;
  }
  return {
    id: distribution.id,
    title: look.title,
    color: look.color,
    initial: look.initial,
    recordCount: distribution.enhancement?.recordCount,
    source: {
      type: 'tiles',
      url: preview.tiles,
      layers: preview.layers,
      minzoom: preview.minzoom,
      maxzoom: preview.maxzoom,
      serverClustering: true,
    },
  };
};
