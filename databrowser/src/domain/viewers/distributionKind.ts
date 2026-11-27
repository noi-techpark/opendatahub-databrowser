// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RealtimeEntity, ViewerDistribution } from './types';

/** The media type without its parameters, in lower case. */
export const viewerMediaType = (distribution: ViewerDistribution) =>
  distribution.mediaType?.split(';')[0].trim().toLowerCase();

// The entity names the catalog registers for GTFS-RT and SIRI
const entityNames: Record<string, RealtimeEntity> = {
  VehiclePosition: 'vehicles',
  TripUpdate: 'trips',
  Alert: 'alerts',
  VM: 'vehicles',
  VehicleMonitoring: 'vehicles',
  ET: 'trips',
  EstimatedTimetable: 'trips',
  SX: 'alerts',
  SituationExchange: 'alerts',
};

// The last path segment of the access URLs that serve them
const pathNames: Record<string, RealtimeEntity> = {
  'vehicle-positions': 'vehicles',
  'trip-updates': 'trips',
  'service-alerts': 'alerts',
  vm: 'vehicles',
  et: 'trips',
  sx: 'alerts',
};

const lastSegment = (url: string | undefined) => {
  try {
    return new URL(url ?? '').pathname.split('/').filter(Boolean).at(-1);
  } catch {
    return undefined;
  }
};

/**
 * What a realtime feed holds, from the catalog's standard entity, else from
 * its access URL; never from the distribution's id.
 */
export const realtimeEntity = (
  distribution: ViewerDistribution
): RealtimeEntity | undefined =>
  entityNames[distribution.standard.entity ?? ''] ??
  pathNames[lastSegment(distribution.accessURL)?.toLowerCase() ?? ''];
