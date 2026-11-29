// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import { at, isObject, list, num, obj, text } from '../../live/feedTree';
import { FeedError } from '../../live/liveFeed';
import type { LiveOpen } from '../../live/livePoller';
import { readJsonStream } from '../../live/liveStream';

export interface GbfsFile {
  name: string;
  url: string;
  state: 'ok' | 'failed' | 'unread';
  bytes?: number;
  lastUpdated?: number;
  ttl?: number;
  error?: string;
  body?: unknown;
}

interface Station {
  id: string;
  name: string;
  lat?: number;
  lon?: number;
  address?: string;
  region?: string;
  capacity?: number;
  virtual?: boolean;
  bikes?: number;
  bikesDisabled?: number;
  docks?: number;
  installed?: boolean;
  renting?: boolean;
  returning?: boolean;
  reportedAt?: number;
}

interface FreeVehicle {
  id: string;
  lat?: number;
  lon?: number;
  type?: string;
  reserved?: boolean;
  disabled?: boolean;
  stationId?: string;
  range?: number;
}

interface VehicleType {
  id: string;
  name?: string;
  formFactor?: string;
  propulsion?: string;
  maxRange?: number;
}

interface RentalHours {
  days: string[];
  start?: string;
  end?: string;
  userTypes: string[];
}

export interface Gbfs {
  version?: string;
  lastUpdated?: number;
  ttl?: number;
  language?: string;
  files: GbfsFile[];
  // keys of viewers.gbfs.system
  system: { key: string; value: string; href?: string }[];
  stations: Station[];
  vehicles: FreeVehicle[];
  vehicleTypes: VehicleType[];
  pricing: {
    id: string;
    name?: string;
    price?: string;
    description?: string;
  }[];
  hours: RentalHours[];
  regions: { id: string; name?: string }[];
  stationFeatures: MapFeatureInput[];
  vehicleFeatures: MapFeatureInput[];
}

// Read in this order; the others the discovery lists are shown, not read
const readable = [
  'system_information',
  'station_information',
  'station_status',
  'free_bike_status',
  'vehicle_status',
  'vehicle_types',
  'system_pricing_plans',
  'system_hours',
  'system_regions',
];

// The long lists of a feed, decoded one element at a time
const lists = ['stations', 'bikes', 'vehicles', 'regions'];

const bool = (node: unknown, key: string) => {
  const value = obj(node)[key];
  if (typeof value === 'boolean') return value;
  return value === 1 ? true : value === 0 ? false : undefined;
};

// GBFS 2 writes POSIX seconds, GBFS 3 RFC 3339
const when = (node: unknown, key: string) => {
  const value = obj(node)[key];
  if (typeof value === 'number') return value * 1000;
  const ms = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isNaN(ms) ? undefined : ms;
};

// GBFS 3 localises names as lists of { text, language }
const localized = (node: unknown, key: string) =>
  text(node, key) ?? text(at(node, key), 'text');

const discoveryOf = (body: unknown) => {
  const data = obj(obj(body).data);
  // GBFS 3 lists the feeds directly, GBFS 2 per language
  if (Array.isArray(data.feeds))
    return { language: undefined, feeds: data.feeds };
  const language = 'en' in data ? 'en' : Object.keys(data)[0];
  return { language, feeds: list(obj(data[language ?? '']).feeds) };
};

const systemFacts = (info: unknown) =>
  [
    { key: 'name', value: localized(info, 'name') },
    { key: 'operator', value: localized(info, 'operator') },
    { key: 'systemId', value: text(info, 'system_id') },
    { key: 'language', value: text(info, 'language') },
    { key: 'timezone', value: text(info, 'timezone') },
    { key: 'phone', value: text(info, 'phone_number') },
    { key: 'email', value: text(info, 'email') },
    { key: 'url', value: text(info, 'url'), href: text(info, 'url') },
    {
      key: 'purchaseUrl',
      value: text(info, 'purchase_url'),
      href: text(info, 'purchase_url'),
    },
    {
      key: 'rentalApps',
      value: Object.keys(obj(obj(info).rental_apps)).join(', ') || undefined,
    },
  ].flatMap((fact) =>
    fact.value == null ? [] : [{ ...fact, value: fact.value }]
  );

const point = (lon?: number, lat?: number) =>
  lon == null || lat == null
    ? undefined
    : { type: 'Point' as const, coordinates: [lon, lat] as [number, number] };

const readFile = async (
  open: LiveOpen,
  name: string,
  url: string
): Promise<GbfsFile> => {
  if (!readable.includes(name)) return { name, url, state: 'unread' };
  try {
    const { body, bytes } = await open(url, 'application/json');
    const document = await readJsonStream(body, lists);
    return {
      name,
      url,
      state: 'ok',
      bytes: bytes(),
      lastUpdated: when(document, 'last_updated'),
      ttl: num(document, 'ttl'),
      body: document,
    };
  } catch (err) {
    // A feed that fails alone leaves the rest of the system on the page
    return {
      name,
      url,
      state: 'failed',
      error: err instanceof FeedError ? err.reason : 'format',
    };
  }
};

const stationsOf = (
  data: (name: string) => Record<string, unknown>
): Station[] => {
  const statusOf = new Map(
    list(data('station_status').stations).map((s) => [text(s, 'station_id'), s])
  );
  return list(data('station_information').stations).map((info) => {
    const id = text(info, 'station_id') ?? '?';
    const status = statusOf.get(id);
    return {
      id,
      name: localized(info, 'name') ?? id,
      lat: num(info, 'lat'),
      lon: num(info, 'lon'),
      address: text(info, 'address'),
      region: text(info, 'region_id'),
      capacity: num(info, 'capacity'),
      virtual: bool(info, 'is_virtual_station'),
      bikes:
        num(status, 'num_bikes_available') ??
        num(status, 'num_vehicles_available'),
      bikesDisabled:
        num(status, 'num_bikes_disabled') ??
        num(status, 'num_vehicles_disabled'),
      docks: num(status, 'num_docks_available'),
      installed: bool(status, 'is_installed'),
      renting: bool(status, 'is_renting'),
      returning: bool(status, 'is_returning'),
      reportedAt: when(status, 'last_reported'),
    };
  });
};

/** A GBFS system: the discovery file, then each feed it lists that the page shows. */
export const loadGbfs = async (
  discoveryUrl: string,
  body: ReadableStream<Uint8Array>,
  open: LiveOpen
): Promise<Gbfs> => {
  const discovery = await readJsonStream(body, []);
  if (!isObject(discovery)) throw new FeedError('format');
  const { language, feeds } = discoveryOf(discovery);
  const files: GbfsFile[] = [
    {
      name: 'gbfs',
      url: discoveryUrl,
      state: 'ok',
      lastUpdated: when(discovery, 'last_updated'),
      ttl: num(discovery, 'ttl'),
      body: discovery,
    },
    ...(await Promise.all(
      feeds.map((feed) =>
        readFile(open, text(feed, 'name') ?? '?', text(feed, 'url') ?? '')
      )
    )),
  ];

  const data = (name: string) =>
    obj(
      obj(files.find((file) => file.name === name && file.state === 'ok')?.body)
        .data
    );

  const vehicleTypes = list(data('vehicle_types').vehicle_types).map(
    (type): VehicleType => ({
      id: text(type, 'vehicle_type_id') ?? '?',
      name: localized(type, 'name'),
      formFactor: text(type, 'form_factor'),
      propulsion: text(type, 'propulsion_type'),
      maxRange: num(type, 'max_range_meters'),
    })
  );
  const typeOf = new Map(vehicleTypes.map((type) => [type.id, type]));
  const stations = stationsOf(data);
  const vehicles = list(
    data('free_bike_status').bikes ?? data('vehicle_status').vehicles
  ).map((bike): FreeVehicle => ({
    id: text(bike, 'bike_id') ?? text(bike, 'vehicle_id') ?? '?',
    lat: num(bike, 'lat'),
    lon: num(bike, 'lon'),
    type:
      typeOf.get(text(bike, 'vehicle_type_id') ?? '')?.name ??
      text(bike, 'vehicle_type_id'),
    reserved: bool(bike, 'is_reserved'),
    disabled: bool(bike, 'is_disabled'),
    stationId: text(bike, 'station_id'),
    range: num(bike, 'current_range_meters'),
  }));

  return {
    version: text(discovery, 'version'),
    lastUpdated: when(discovery, 'last_updated'),
    ttl: num(discovery, 'ttl'),
    language,
    files,
    system: systemFacts(data('system_information')),
    stations,
    vehicles,
    vehicleTypes,
    pricing: list(data('system_pricing_plans').plans).map((plan) => ({
      id: text(plan, 'plan_id') ?? '?',
      name: localized(plan, 'name'),
      price:
        [text(plan, 'price'), text(plan, 'currency')]
          .filter(Boolean)
          .join(' ') || undefined,
      description: localized(plan, 'description'),
    })),
    hours: list(data('system_hours').rental_hours).map((hours) => ({
      days: list(obj(hours).days).map(String),
      start: text(hours, 'start_time'),
      end: text(hours, 'end_time'),
      userTypes: list(obj(hours).user_types).map(String),
    })),
    regions: list(data('system_regions').regions).map((region) => ({
      id: text(region, 'region_id') ?? '?',
      name: localized(region, 'name'),
    })),
    stationFeatures: stations.flatMap((station) => {
      const geometry = point(station.lon, station.lat);
      return geometry == null
        ? []
        : [
            {
              id: station.id,
              title: station.name,
              geometry,
              properties: {
                bikes: station.bikes,
                docks: station.docks,
                installed: station.installed,
                renting: station.renting,
              },
            },
          ];
    }),
    vehicleFeatures: vehicles.flatMap((vehicle) => {
      const geometry = point(vehicle.lon, vehicle.lat);
      return geometry == null
        ? []
        : [
            {
              id: vehicle.id,
              title: vehicle.type ?? vehicle.id,
              geometry,
              properties: {
                reserved: vehicle.reserved,
                disabled: vehicle.disabled,
                station: vehicle.stationId,
              },
            },
          ];
    }),
  };
};
