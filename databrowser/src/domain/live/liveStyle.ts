// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureStyle, MapLayerFeature } from 'opendatahub-vue-design/map';
import { liveLabel } from './liveLabel';

/** A position older than this is drawn dimmed: the vehicle may have left the feed's coverage. */
export const staleAfterMs = 5 * 60_000;

/** The longest label drawn in a pill on the map; a longer one is shown only in the card. */
export const maxMapLabel = 6;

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
 * What a live marker shows: its label when it is short enough for the map, and
 * `stale` when the feed has not reported it for a while. The bearing is passed
 * too, though the callout marker the home draws shows no arrow. The component
 * draws it and knows no feed.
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
    const label = liveLabel(properties);
    if (label !== undefined && label.length <= maxMapLabel) style.label = label;
    if (typeof properties.bearing === 'number') {
      style.bearing = properties.bearing;
    }
    if (isStale(feature)) style.state = 'stale';
    return style;
  };
}
