// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// The read API of opendatahub-transit-graph, as its contract
// transit-graph.openapi.yaml defines it

export type Standard = 'gtfs' | 'netex';

// `date` is GTFS YYYYMMDD, `time` a service time that may pass 24:00, `refs`
// and `xml` the untyped reference list and XML of a NeTEx node
export type ColumnType =
  | 'id'
  | 'string'
  | 'integer'
  | 'number'
  | 'enum'
  | 'boolean'
  | 'date'
  | 'time'
  | 'datetime'
  | 'latitude'
  | 'longitude'
  | 'geometry'
  | 'refs'
  | 'xml';

export interface Layer {
  id: string;
  title: string;
  version: string;
  kind: 'base' | 'extension';
  adds: string;
}

export interface ColumnDescriptor {
  name: string;
  type: ColumnType;
  title?: string;
  values?: Record<string, string>;
  // Target types in order; a reference resolves to the first that has the id
  ref?: { types: string[] };
  filterable: boolean;
  layer?: string;
}

export interface LensDescriptor {
  name: string;
  title: string;
  layer: string;
  parameters?: string[];
}

export interface TypeDescriptor {
  name: string;
  title: string;
  source: string;
  key: string[];
  nameFields: string[];
  columns: ColumnDescriptor[];
  lenses: LensDescriptor[];
  layer?: string;
  count: number;
  present: boolean;
}

export interface GraphVersion {
  distribution: string;
  standard: Standard;
  version: string;
  loadedAt: string;
  layers: Layer[];
  types: TypeDescriptor[];
}

export type Row = Record<string, string | null> & { _id: string };

export interface EntityPage {
  version: string;
  type: string;
  items: Row[];
  next?: string;
  prev?: string;
  matched: number;
  estimated: boolean;
}

export interface Entity {
  version: string;
  type: string;
  id: string;
  name?: string;
  row: Row;
}

export interface Reference {
  column: string;
  type?: string;
  id: string;
  name?: string;
}

export interface ReferenceList {
  version: string;
  refs: Reference[];
}

export interface Referrer {
  type: string;
  column: string;
  count: number;
  estimated: boolean;
}

export interface ReferrerList {
  version: string;
  referrers: Referrer[];
}

export interface SearchHit {
  type: string;
  id: string;
  name: string;
}

export interface SearchResult {
  version: string;
  q: string;
  hits: SearchHit[];
  counts: Record<string, number>;
  estimated: string[];
}

export interface Departure {
  time: string;
  dayOffset: number;
  at: string;
  tripId: string;
  tripStart?: string;
  routeId: string;
  routeName: string;
  headsign: string;
  stopId: string;
  stopName: string;
}

export interface DepartureSkips {
  noPickup: number;
  lastStop: number;
  notRunning: number;
  untimed: number;
}

export interface DeparturesLens {
  version: string;
  stop: string;
  date: string;
  timezone: string;
  stops: string[];
  departures: Departure[];
  skipped: DepartureSkips;
}

export interface ServiceDatesLens {
  version: string;
  serviceId: string;
  dates: string[];
  added: string[];
  removed: string[];
  range?: { start: string; end: string; weekdays: string[] };
}

export interface StopSequenceItem {
  sequence: number;
  stopType: string;
  stopId: string;
  stopName: string;
  arrival?: string;
  departure?: string;
  pickup?: string;
  dropOff?: string;
}

export interface Frequency {
  start: string;
  end: string;
  headwaySecs: number;
  exactTimes: boolean;
}

export interface StopSequenceLens {
  version: string;
  trip: string;
  items: StopSequenceItem[];
  frequencies: Frequency[];
}

export const filterOperators = [
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'like',
  'isnull',
  'isnotnull',
  'has',
] as const;

export type FilterOperator = (typeof filterOperators)[number];

export const isFilterOperator = (value: string): value is FilterOperator =>
  filterOperators.some((operator) => operator === value);

export interface Filter {
  column: string;
  operator: FilterOperator;
  value: string;
}

export interface ListQuery {
  filters: Filter[];
  sort?: string;
  q?: string;
  cursor?: string;
  limit: number;
}
