// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from '@odh/design-system/map';
import { FeedError } from './liveFeed';
import { liveLabel } from './liveLabel';

type Scalar = string | number | boolean;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function scalar(value: unknown): Scalar | undefined {
  if (typeof value === 'string') return value === '' ? undefined : value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return undefined;
}

/** A number, or a numeric string such as the 64-bit timestamps JSON feeds write as text. */
function numeric(value: unknown): number | undefined {
  if (typeof value === 'number')
    return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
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
 * The vehicles of a GTFS-RT VehiclePosition feed in its JSON form: one feature per entity that has
 * a position inside the world. A vehicle is known by its own id, else by the entity's, and titled
 * by its label, else by that id; never by its route, which names no vehicle.
 */
export function decodeGtfsRtJson(text: string): MapFeatureInput[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new FeedError('format');
  }
  const entities = isObject(parsed) ? parsed.entity : undefined;
  if (isObject(parsed) && isObject(parsed.header) && entities == null)
    return [];
  if (!Array.isArray(entities)) throw new FeedError('format');
  const features = entities.flatMap((entity): MapFeatureInput[] => {
    if (!isObject(entity) || !isObject(entity.vehicle)) return [];
    const vehicle = entity.vehicle;
    const coordinates = isObject(vehicle.position)
      ? position(
          numeric(vehicle.position.longitude),
          numeric(vehicle.position.latitude)
        )
      : undefined;
    if (!coordinates) return [];
    const descriptor = isObject(vehicle.vehicle) ? vehicle.vehicle : {};
    const trip = isObject(vehicle.trip) ? vehicle.trip : {};
    const id = scalar(descriptor.id) ?? scalar(entity.id);
    if (id === undefined) return [];
    const key = String(id);
    const bearing = numeric(
      isObject(vehicle.position) ? vehicle.position.bearing : undefined
    );
    const speed = numeric(
      isObject(vehicle.position) ? vehicle.position.speed : undefined
    );
    const properties = present({
      id: key,
      vehicle_label: scalar(descriptor.label),
      route_id: scalar(trip.route_id),
      trip_id: scalar(trip.trip_id),
      bearing,
      speed,
      current_status: scalar(vehicle.current_status),
      stop_id: scalar(vehicle.stop_id),
      timestamp: numeric(vehicle.timestamp),
    });
    return [
      {
        id: key,
        title: String(scalar(descriptor.label) ?? key),
        geometry: { type: 'Point', coordinates },
        properties,
      },
    ];
  });
  return unique(features);
}

function childText(
  parent: Element | null,
  ...path: string[]
): string | undefined {
  let node: Element | null = parent;
  for (const name of path) {
    if (!node) return undefined;
    node = [...node.children].find((child) => child.localName === name) ?? null;
  }
  const text = node?.textContent?.trim();
  return text ? text : undefined;
}

/**
 * The vehicles of a SIRI vehicle-monitoring answer: one feature per VehicleActivity. The text is
 * parsed as XML and read through the DOM, never inserted into the page.
 */
export function decodeSiriVm(text: string): MapFeatureInput[] {
  // A SIRI answer declares no document type. A browser expands the entities one declares, which is
  // how a small answer becomes a large one, so such an answer is refused unread.
  if (/<!(?:DOCTYPE|ENTITY)/i.test(text)) throw new FeedError('format');
  const document = new DOMParser().parseFromString(text, 'text/xml');
  if (document.getElementsByTagName('parsererror').length > 0) {
    throw new FeedError('format');
  }
  if (document.documentElement.localName !== 'Siri') {
    throw new FeedError('format');
  }
  // Matched by local name, so a prefixed or default namespace reads the same.
  const activities = [...document.getElementsByTagName('*')].filter(
    (element) => element.localName === 'VehicleActivity'
  );
  const features = activities.flatMap((activity): MapFeatureInput[] => {
    const journey =
      [...activity.children].find(
        (child) => child.localName === 'MonitoredVehicleJourney'
      ) ?? null;
    if (!journey) return [];
    const coordinates = position(
      numeric(childText(journey, 'VehicleLocation', 'Longitude')),
      numeric(childText(journey, 'VehicleLocation', 'Latitude'))
    );
    if (!coordinates) return [];
    const id =
      childText(journey, 'VehicleRef') ??
      childText(journey, 'FramedVehicleJourneyRef', 'DatedVehicleJourneyRef');
    if (id === undefined) return [];
    const properties = present({
      id,
      published_line_name: childText(journey, 'PublishedLineName'),
      line_ref: childText(journey, 'LineRef'),
      direction_ref: childText(journey, 'DirectionRef'),
      direction_name: childText(journey, 'DirectionName'),
      bearing: numeric(childText(journey, 'Bearing')),
      recorded_at: childText(activity, 'RecordedAtTime'),
    });
    return [
      {
        id,
        title: liveLabel(properties) ?? id,
        geometry: { type: 'Point', coordinates },
        properties,
      },
    ];
  });
  return unique(features);
}
