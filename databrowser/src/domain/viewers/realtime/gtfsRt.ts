// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import { isObject, list, num, obj, text } from '../../live/feedTree';
import { gtfsRtVehicle, gtfsRtVehicles } from '../../live/liveDecode';
import { FeedError } from '../../live/liveFeed';
import { readJsonStream } from '../../live/liveStream';
import type { RealtimeFormat } from './format';
import {
  largestDelay,
  nextStop,
  pointOf,
  type Alert,
  type RealtimeFeed,
  type StopUpdate,
  type Trip,
  type Vehicle,
} from './model';

const seconds = (node: unknown, ...path: string[]) => {
  const value = num(node, ...path);
  return value == null ? undefined : value * 1000;
};

const translations = (node: unknown): Record<string, string> =>
  Object.fromEntries(
    list(obj(node).translation).flatMap((translation) => {
      const value = text(translation, 'text');
      return value == null
        ? []
        : [[text(translation, 'language') ?? '', value]];
    })
  );

// A vehicle of the table is a vehicle of the map, by the same rules
const vehicleOf = ({
  id,
  title,
  properties,
  geometry,
}: MapFeatureInput): Vehicle => ({
  id,
  label: title,
  position: pointOf(geometry),
  tripId: text(properties, 'trip_id'),
  routeId: text(properties, 'route_id'),
  reportedAt: seconds(properties, 'timestamp'),
  status: text(properties, 'current_status'),
  stopId: text(properties, 'stop_id'),
});

const vehicleEntity: RealtimeFormat['vehicleEntity'] = (tree, id) =>
  list(obj(tree).entity).find((entity) => gtfsRtVehicle(entity)?.id === id);

const stopOf = (update: unknown): StopUpdate => ({
  order: num(update, 'stop_sequence'),
  stopId: text(update, 'stop_id') ?? '–',
  arrivalDelay: num(update, 'arrival', 'delay'),
  departureDelay: num(update, 'departure', 'delay'),
  expected:
    seconds(update, 'arrival', 'time') ?? seconds(update, 'departure', 'time'),
  cancelled: text(update, 'schedule_relationship') === 'SKIPPED',
});

const tripOf = (entity: unknown, at: number | undefined): Trip | undefined => {
  const update = obj(obj(entity).trip_update);
  const id = text(entity, 'id');
  const tripId = text(update, 'trip', 'trip_id');
  if (id == null || tripId == null) return undefined;
  const stops = list(update.stop_time_update).map(stopOf);
  return {
    id,
    tripId,
    routeId: text(update, 'trip', 'route_id'),
    direction: text(update, 'trip', 'direction_id'),
    startDate: text(update, 'trip', 'start_date'),
    vehicle: text(update, 'vehicle', 'label') ?? text(update, 'vehicle', 'id'),
    reportedAt: seconds(update, 'timestamp'),
    stops,
    largestDelay: largestDelay(stops),
    nextStop: nextStop(stops, at),
    cancelled: text(update, 'trip', 'schedule_relationship') === 'CANCELED',
  };
};

const alertOf = (entity: unknown): Alert | undefined => {
  const alert = obj(entity).alert;
  const id = text(entity, 'id');
  if (id == null || !isObject(alert)) return undefined;
  const informed = list(alert.informed_entity);
  const ids = (...path: string[]) => [
    ...new Set(informed.flatMap((e) => text(e, ...path) ?? [])),
  ];
  return {
    id,
    effect: text(alert, 'effect'),
    cause: text(alert, 'cause'),
    severity: text(alert, 'severity_level'),
    periods: list(alert.active_period).map((period) => ({
      start: seconds(period, 'start'),
      end: seconds(period, 'end'),
    })),
    routes: ids('route_id'),
    stops: ids('stop_id'),
    trips: ids('trip', 'trip_id'),
    header: translations(alert.header_text),
    description: translations(alert.description_text),
    url: Object.values(translations(alert.url))[0],
  };
};

/** A decoded GTFS-RT feed, from JSON or protobuf alike, with every entity type it holds. */
export const gtfsRtFeed = (feed: unknown): RealtimeFeed => {
  if (!isObject(feed) || !isObject(feed.header)) throw new FeedError('format');
  const timestamp = seconds(feed.header, 'timestamp');
  const entities = list(feed.entity);
  const features = gtfsRtVehicles(feed);
  const vehicles = features.map(vehicleOf);
  const trips = entities.flatMap((e) =>
    isObject(obj(e).trip_update) ? (tripOf(e, timestamp) ?? []) : []
  );
  const alerts = entities.flatMap((e) => alertOf(e) ?? []);
  return {
    timestamp,
    facts: [
      { key: 'timestamp', value: timestamp, time: true },
      { key: 'version', value: text(feed.header, 'gtfs_realtime_version') },
      { key: 'incrementality', value: text(feed.header, 'incrementality') },
      { key: 'entities', value: entities.length },
      { key: 'vehicles', value: vehicles.length },
      { key: 'trips', value: trips.length },
      { key: 'alerts', value: alerts.length },
    ],
    vehicles,
    trips,
    alerts,
    features,
    tree: feed,
  };
};

export const gtfsRtProtobuf: RealtimeFormat = {
  id: 'gtfsRtProtobuf',
  accept: 'application/x-protobuf',
  decode: async (body) => {
    const { readProtobufStream } = await import('./protobuf');
    return gtfsRtFeed(await readProtobufStream(body));
  },
  terms: 'gtfsRt',
  vehicleEntity,
};

export const gtfsRtJson: RealtimeFormat = {
  id: 'gtfsRtJson',
  accept: 'application/json',
  decode: async (body) => gtfsRtFeed(await readJsonStream(body, ['entity'])),
  terms: 'gtfsRt',
  vehicleEntity,
};
