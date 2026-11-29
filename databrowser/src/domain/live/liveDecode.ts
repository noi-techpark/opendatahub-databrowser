// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import { at, collect, isObject, num, text } from './feedTree';
import { FeedError } from './liveFeed';
import { liveLabel } from './liveLabel';
import { readJsonStream, readXmlStream } from './liveStream';

type Scalar = string | number | boolean;

function scalar(value: unknown): Scalar | undefined {
  if (typeof value === 'string') return value === '' ? undefined : value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return undefined;
}

function position(
  longitude: number | undefined,
  latitude: number | undefined
): [number, number] | undefined {
  if (longitude === undefined || latitude === undefined) return undefined;
  if (longitude === 0 && latitude === 0) return undefined;
  if (Math.abs(longitude) > 180 || Math.abs(latitude) > 90) return undefined;
  return [longitude, latitude];
}

function present<T extends Record<string, Scalar | undefined>>(values: T) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined)
  ) as Record<string, Scalar>;
}

function unique(features: MapFeatureInput[]): MapFeatureInput[] {
  const byId = new Map<string, MapFeatureInput>();
  for (const feature of features) byId.set(feature.id, feature);
  return [...byId.values()];
}

/**
 * The vehicle of one GTFS-RT entity, when it has a position inside the world. A vehicle is known by
 * its own id, else by the entity's, and titled by its label, else by that id; never by its route,
 * which names no vehicle.
 */
export function gtfsRtVehicle(entity: unknown): MapFeatureInput | undefined {
  if (!isObject(entity) || !isObject(entity.vehicle)) return undefined;
  const vehicle = entity.vehicle;
  const place = isObject(vehicle.position) ? vehicle.position : {};
  const coordinates = position(num(place.longitude), num(place.latitude));
  if (!coordinates) return undefined;
  const descriptor = isObject(vehicle.vehicle) ? vehicle.vehicle : {};
  const trip = isObject(vehicle.trip) ? vehicle.trip : {};
  const id = scalar(descriptor.id) ?? scalar(entity.id);
  if (id === undefined) return undefined;
  const key = String(id);
  const properties = present({
    id: key,
    vehicle_label: scalar(descriptor.label),
    route_id: scalar(trip.route_id),
    trip_id: scalar(trip.trip_id),
    bearing: num(place.bearing),
    speed: num(place.speed),
    current_status: scalar(vehicle.current_status),
    stop_id: scalar(vehicle.stop_id),
    timestamp: num(vehicle.timestamp),
  });
  return {
    id: key,
    title: String(scalar(descriptor.label) ?? key),
    geometry: { type: 'Point', coordinates },
    properties,
  };
}

/** The vehicles of a decoded GTFS-RT feed, JSON or protobuf: one feature per entity with a position. */
export function gtfsRtVehicles(feed: unknown): MapFeatureInput[] {
  const entities = isObject(feed) ? feed.entity : undefined;
  if (isObject(feed) && isObject(feed.header) && entities == null) return [];
  if (!Array.isArray(entities)) throw new FeedError('format');
  return unique(entities.flatMap((entity) => gtfsRtVehicle(entity) ?? []));
}

export const decodeGtfsRtJson = async (body: ReadableStream<Uint8Array>) =>
  gtfsRtVehicles(await readJsonStream(body, ['entity']));

/** The vehicle of one SIRI VehicleActivity, read from XML or JSON alike. */
export function siriVehicle(activity: unknown): MapFeatureInput | undefined {
  const journey = at(activity, 'MonitoredVehicleJourney');
  const coordinates = position(
    num(journey, 'VehicleLocation', 'Longitude'),
    num(journey, 'VehicleLocation', 'Latitude')
  );
  if (!coordinates) return undefined;
  const id =
    text(journey, 'VehicleRef') ??
    text(journey, 'FramedVehicleJourneyRef', 'DatedVehicleJourneyRef');
  if (id === undefined) return undefined;
  const properties = present({
    id,
    published_line_name: text(journey, 'PublishedLineName'),
    line_ref: text(journey, 'LineRef'),
    direction_ref: text(journey, 'DirectionRef'),
    direction_name: text(journey, 'DirectionName'),
    journey_ref: text(
      journey,
      'FramedVehicleJourneyRef',
      'DatedVehicleJourneyRef'
    ),
    delay: text(journey, 'Delay'),
    bearing: num(journey, 'Bearing'),
    recorded_at: text(activity, 'RecordedAtTime'),
  });
  return {
    id,
    title: liveLabel(properties) ?? id,
    geometry: { type: 'Point', coordinates },
    properties,
  };
}

/** The vehicles of a decoded SIRI answer: one feature per VehicleActivity with a position. */
export function siriVehicles(document: unknown): MapFeatureInput[] {
  if (!isObject(document) || !isObject(document.Siri))
    throw new FeedError('format');
  return unique(
    collect(document.Siri, 'VehicleActivity').flatMap(
      (activity) => siriVehicle(activity) ?? []
    )
  );
}

export const decodeSiriVm = async (body: ReadableStream<Uint8Array>) =>
  siriVehicles(await readXmlStream(body, ['VehicleActivity']));
