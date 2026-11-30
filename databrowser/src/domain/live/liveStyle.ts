// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  MapFeatureStyle,
  MapLayerFeature,
} from 'opendatahub-vue-design/map';

/** A position older than this is drawn dimmed: the vehicle may have left the feed's coverage. */
export const staleAfterMs = 5 * 60_000;

/**
 * The zoom from which a viewer's map draws its callouts. The design system's
 * layer places a pill only where it covers no pin or dot, so a feed read whole
 * names its vehicles at every zoom, as far as the room goes.
 */
export const calloutMinZoom = 0;

export interface LiveStyleOptions {
  now?: () => number;
  staleAfterMs?: number;
  /** Decides `stale` in place of the position's age, for a page that keeps its own clock. */
  stale?: (feature: MapLayerFeature) => boolean;
}

export function reportedAt(
  properties: Record<string, unknown>
): number | undefined {
  const { timestamp, recorded_at: recorded } = properties;
  if (typeof timestamp === 'number') return timestamp * 1000;
  if (typeof recorded === 'string') {
    const parsed = Date.parse(recorded);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/**
 * What a live marker shows: the feature's title, the name its list row shows,
 * as the label of its callout, and `stale` when the feed has not reported it
 * for a while. The design system's layer draws a pill only where there is
 * room, so no length is cut here. The bearing is passed too, though a callout
 * shows no arrow. The component draws it and knows no feed.
 */
export function liveFeatureStyle(options: LiveStyleOptions = {}) {
  const now = options.now ?? Date.now;
  const limit = options.staleAfterMs ?? staleAfterMs;
  const isStale =
    options.stale ??
    ((feature: MapLayerFeature) => {
      const at = reportedAt(feature.properties);
      return at !== undefined && now() - at > limit;
    });
  return (feature: MapLayerFeature): MapFeatureStyle | undefined => {
    const { properties } = feature;
    const style: MapFeatureStyle = {};
    if (feature.title !== '') style.label = feature.title;
    if (typeof properties.bearing === 'number') {
      style.bearing = properties.bearing;
    }
    if (isStale(feature)) style.state = 'stale';
    return style;
  };
}
