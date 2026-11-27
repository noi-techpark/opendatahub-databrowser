// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureStyle, MapLayerFeature } from '@odh/design-system/map';

/** A position older than this is drawn dimmed: the vehicle may have left the feed's coverage. */
export const staleAfterMs = 5 * 60_000;

export interface LiveStyleOptions {
  now?: () => number;
  staleAfterMs?: number;
  /** The short name of a route, from a loaded static distribution; the vehicle's own label otherwise. */
  routeName?: (routeId: string) => string | undefined;
}

function reportedAt(properties: Record<string, unknown>): number | undefined {
  const { timestamp, recorded_at: recorded } = properties;
  if (typeof timestamp === 'number') return timestamp * 1000;
  if (typeof recorded === 'string') {
    const parsed = Date.parse(recorded);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/**
 * What a live marker shows: the arrow of its bearing, its label, and `stale` when the feed has not
 * reported it for a while. The component draws it and knows no feed.
 */
export function liveFeatureStyle(options: LiveStyleOptions = {}) {
  const now = options.now ?? Date.now;
  const limit = options.staleAfterMs ?? staleAfterMs;
  return (feature: MapLayerFeature): MapFeatureStyle | undefined => {
    const { properties } = feature;
    const style: MapFeatureStyle = {};
    const routeId = properties.route_id;
    const named =
      typeof routeId === 'string' ? options.routeName?.(routeId) : undefined;
    style.label = named ?? feature.title;
    if (typeof properties.bearing === 'number') {
      style.bearing = properties.bearing;
    }
    const at = reportedAt(properties);
    if (at !== undefined && now() - at > limit) style.state = 'stale';
    return style;
  };
}
