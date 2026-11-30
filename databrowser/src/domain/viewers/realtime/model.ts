// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  MapFeatureGeometry,
  MapFeatureInput,
} from 'opendatahub-vue-design/map';
import type { RealtimeEntity } from './format';

// What the three realtime views show, read from GTFS-RT or SIRI. Nothing is
// joined from other distributions: stops, routes and trips are their ids

export interface Vehicle {
  id: string;
  label: string;
  tripId?: string;
  routeId?: string;
  // ms since epoch, the vehicle's own report
  reportedAt?: number;
  status?: string;
  stopId?: string;
  // seconds, SIRI VM only
  delay?: number;
  // [longitude, latitude]
  position?: [number, number];
}

export interface StopUpdate {
  order?: number;
  stopId: string;
  // seconds; GTFS-RT gives delays, SIRI ET the times they follow from
  arrivalDelay?: number;
  departureDelay?: number;
  aimed?: number;
  expected?: number;
  cancelled: boolean;
}

export interface Trip {
  id: string;
  tripId: string;
  routeId?: string;
  direction?: string;
  startDate?: string;
  vehicle?: string;
  reportedAt?: number;
  stops: StopUpdate[];
  largestDelay?: number;
  nextStop?: StopUpdate;
  cancelled: boolean;
}

export interface Period {
  start?: number;
  end?: number;
}

export interface Alert {
  id: string;
  effect?: string;
  cause?: string;
  severity?: string;
  periods: Period[];
  routes: string[];
  stops: string[];
  trips: string[];
  // texts by language; '' where the feed states none
  header: Record<string, string>;
  description: Record<string, string>;
  url?: string;
}

/** A fact of the answer for the Feed view: a message key of the viewer and its value. */
export interface FeedFact {
  key: string;
  value: string | number | undefined;
  time?: boolean;
}

export interface RealtimeFeed {
  // ms since epoch: the header timestamp of GTFS-RT, ResponseTimestamp of SIRI
  timestamp?: number;
  facts: FeedFact[];
  vehicles: Vehicle[];
  trips: Trip[];
  alerts: Alert[];
  features: MapFeatureInput[];
  tree: unknown;
}

/** The position of a vehicle feature, which is always a point. */
export const pointOf = (
  geometry: MapFeatureGeometry
): [number, number] | undefined =>
  geometry.type === 'Point'
    ? [geometry.coordinates[0], geometry.coordinates[1]]
    : undefined;

const stopDelay = (stop: StopUpdate) =>
  stop.arrivalDelay ?? stop.departureDelay;

export const largestDelay = (stops: StopUpdate[]) =>
  stops.reduce<number | undefined>((largest, stop) => {
    const delay = stopDelay(stop);
    if (delay == null) return largest;
    return largest == null || Math.abs(delay) > Math.abs(largest)
      ? delay
      : largest;
  }, undefined);

// Without times only the order is known: the first stop listed is next
export const nextStop = (stops: StopUpdate[], at: number | undefined) =>
  stops.find(
    (stop) => stop.expected != null && at != null && stop.expected >= at
  ) ?? stops[0];

export const isActive = (alert: Alert, at: number) =>
  alert.periods.length === 0 ||
  alert.periods.some(
    ({ start, end }) => (start ?? -Infinity) <= at && at <= (end ?? Infinity)
  );

export const countOf = (feed: RealtimeFeed, entity: RealtimeEntity) =>
  feed[entity].length;
