// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import {
  at,
  collect,
  isObject,
  list,
  num,
  obj,
  text,
} from '../../live/feedTree';
import { siriVehicle, siriVehicles } from '../../live/liveDecode';
import { FeedError } from '../../live/liveFeed';
import { readJsonStream, readXmlStream } from '../../live/liveStream';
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

// SIRI and SIRI Lite read alike: values are text or `{ value }`, children
// one or a list, and repeated deliveries are walked by element name

const items = [
  'VehicleActivity',
  'EstimatedVehicleJourney',
  'PtSituationElement',
];

const time = (node: unknown, ...path: string[]) => {
  const value = text(node, ...path);
  const ms = value == null ? NaN : Date.parse(value);
  return Number.isNaN(ms) ? undefined : ms;
};

// PT2M, -PT30S: the ISO 8601 durations of SIRI delays, in seconds
const duration = (value: string | undefined) => {
  const match = value?.match(
    /^(-)?P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/
  );
  if (match == null) return undefined;
  const [, minus, d, h, m, s] = match;
  const total =
    Number(d ?? 0) * 86400 +
    Number(h ?? 0) * 3600 +
    Number(m ?? 0) * 60 +
    Number(s ?? 0);
  return minus ? -total : total;
};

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
  tripId: text(properties, 'journey_ref'),
  routeId: text(properties, 'line_ref'),
  reportedAt: time(properties, 'recorded_at'),
  delay: duration(text(properties, 'delay')),
});

const vehicleEntity: RealtimeFormat['vehicleEntity'] = (tree, id) =>
  collect(obj(tree).Siri, 'VehicleActivity').find(
    (activity) => siriVehicle(activity)?.id === id
  );

const callOf = (call: unknown): StopUpdate => {
  const aimed =
    time(call, 'AimedArrivalTime') ?? time(call, 'AimedDepartureTime');
  const expected =
    time(call, 'ExpectedArrivalTime') ?? time(call, 'ExpectedDepartureTime');
  return {
    order: num(call, 'Order'),
    stopId: text(call, 'StopPointName') ?? text(call, 'StopPointRef') ?? '–',
    arrivalDelay:
      aimed != null && expected != null
        ? Math.round((expected - aimed) / 1000)
        : undefined,
    aimed,
    expected,
    cancelled: text(call, 'Cancellation') === 'true',
  };
};

const tripOf = (journey: unknown, timestamp?: number): Trip | undefined => {
  const tripId =
    text(journey, 'FramedVehicleJourneyRef', 'DatedVehicleJourneyRef') ??
    text(journey, 'EstimatedVehicleJourneyCode');
  if (tripId == null) return undefined;
  const stops = list(obj(at(journey, 'EstimatedCalls')).EstimatedCall).map(
    callOf
  );
  return {
    id: tripId,
    tripId,
    routeId: text(journey, 'PublishedLineName') ?? text(journey, 'LineRef'),
    direction:
      text(journey, 'DestinationDisplay') ?? text(journey, 'DirectionRef'),
    startDate: text(journey, 'FramedVehicleJourneyRef', 'DataFrameRef'),
    vehicle: text(journey, 'VehicleRef'),
    reportedAt: time(journey, 'RecordedAtTime'),
    stops,
    largestDelay: largestDelay(stops),
    nextStop: nextStop(stops, timestamp),
    cancelled: text(journey, 'Cancellation') === 'true',
  };
};

// A situation names its cause in one of many *Reason elements
const reasonOf = (situation: unknown) =>
  Object.entries(obj(situation))
    .filter(([name]) => name.endsWith('Reason'))
    .map(([name]) => `${name.replace(/Reason$/, '')}: ${text(situation, name)}`)
    .join(', ') || undefined;

const byLanguage = (texts: unknown, fallback: string) =>
  Object.fromEntries(
    list(texts).flatMap((entry) => {
      const value = text(entry);
      const language =
        (isObject(entry) ? text(entry, 'lang') : undefined) ?? fallback;
      return value == null ? [] : [[language.toLowerCase(), value]];
    })
  );

const alertOf = (situation: unknown): Alert | undefined => {
  const id = text(situation, 'SituationNumber');
  if (id == null) return undefined;
  const language = text(situation, 'Language') ?? '';
  const affects = at(situation, 'Affects');
  const refs = (name: string) => [
    ...new Set(collect(affects, name).flatMap((ref) => text(ref) ?? [])),
  ];
  return {
    id,
    effect: text(situation, 'Severity'),
    cause: reasonOf(situation) ?? text(situation, 'ReportType'),
    severity: text(situation, 'Progress'),
    periods: list(obj(situation).ValidityPeriod).map((period) => ({
      start: time(period, 'StartTime'),
      end: time(period, 'EndTime'),
    })),
    routes: refs('LineRef'),
    stops: refs('StopPointRef'),
    trips: refs('DatedVehicleJourneyRef'),
    header: byLanguage(obj(situation).Summary, language),
    description: byLanguage(obj(situation).Description, language),
    url: text(situation, 'InfoLinks', 'InfoLink', 'Uri'),
  };
};

/** A decoded SIRI or SIRI Lite answer, whichever of VM, ET and SX deliveries it holds. */
export const siriFeed = (document: unknown): RealtimeFeed => {
  const siri = obj(document).Siri;
  if (!isObject(siri)) throw new FeedError('format');
  const delivery = at(siri, 'ServiceDelivery');
  const timestamp = time(delivery, 'ResponseTimestamp');
  const features = siriVehicles(document);
  const vehicles = features.map(vehicleOf);
  const trips = collect(siri, 'EstimatedVehicleJourney').flatMap(
    (journey) => tripOf(journey, timestamp) ?? []
  );
  const alerts = collect(siri, 'PtSituationElement').flatMap(
    (situation) => alertOf(situation) ?? []
  );
  return {
    timestamp,
    facts: [
      { key: 'responseTimestamp', value: timestamp, time: true },
      { key: 'producer', value: text(delivery, 'ProducerRef') },
      { key: 'moreData', value: text(delivery, 'MoreData') },
      { key: 'siriVersion', value: text(siri, 'version') },
      { key: 'vehicleActivities', value: vehicles.length },
      { key: 'vehicleJourneys', value: trips.length },
      { key: 'situations', value: alerts.length },
    ],
    vehicles,
    trips,
    alerts,
    features,
    tree: document,
  };
};

export const siriJson: RealtimeFormat = {
  id: 'siriJson',
  accept: 'application/json',
  decode: async (body) => siriFeed(await readJsonStream(body, items)),
  terms: 'siri',
  vehicleEntity,
};

export const siriXml: RealtimeFormat = {
  id: 'siriXml',
  accept: 'application/xml, text/xml',
  decode: async (body) => siriFeed(await readXmlStream(body, items)),
  terms: 'siri',
  vehicleEntity,
};
