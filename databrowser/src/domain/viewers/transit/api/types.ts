// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// The read API of opendatahub-public-transport-querify, as its contract
// public-transport-querify.openapi.yaml defines it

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
  // An id of the first key column alone resolves to an entity, as a NeTEx
  // line's id to its version valid now
  partialKey?: boolean;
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
  // A NeTEx node's reference to an id several types have: all of them, and
  // no type
  candidates?: string[];
  column: string;
  type?: string;
  id: string;
  name?: string;
}

export interface ReferenceList {
  version: string;
  refs: Reference[];
  // The cursor of the next page of a node's references
  next?: string;
}

export interface Referrer {
  type: string;
  column: string;
  // The `where` of the referring type's list that lists the entities counted
  where: string;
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
  lens: 'departures';
  version: string;
  stop: string;
  date: string;
  timezone: string;
  stops: string[];
  departures: Departure[];
  skipped: DepartureSkips;
}

export interface ServiceDatesLens {
  lens: 'dates';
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
  lens: 'stop-sequence';
  version: string;
  trip: string;
  items: StopSequenceItem[];
  frequencies: Frequency[];
}

export interface PassingTime {
  order?: number;
  passingTimeId: string;
  stopPointId?: string;
  scheduledStopPointId?: string;
  stopName?: string;
  quayId?: string;
  quayName?: string;
  stopPlaceId?: string;
  stopPlaceName?: string;
  arrival?: string;
  arrivalDayOffset: number;
  departure?: string;
  departureDayOffset: number;
  forBoarding?: boolean;
  forAlighting?: boolean;
  requestStop?: boolean;
  destination?: string;
}

export interface PassingTimesLens {
  lens: 'passing-times';
  version: string;
  serviceJourney: string;
  journeyPattern?: string;
  departureTime?: string;
  dayType?: string;
  items: PassingTime[];
}

// The answer of a lens, told apart by `lens` (getEntityLens)
export type LensAnswer =
  DeparturesLens | ServiceDatesLens | StopSequenceLens | PassingTimesLens;

export type LensName = LensAnswer['lens'];

export type LensOf<N extends LensName> = Extract<LensAnswer, { lens: N }>;

// The query parameters a lens may take; `departures` requires `date`
export interface LensParams {
  date?: string;
}

// The operators of `where` the client offers; the empty tests `eq.null` and
// `neq.null` take no value
export const filterOperators = [
  'eq',
  'neq',
  'gt',
  'gteq',
  'lt',
  'lteq',
  'like',
  'eq.null',
  'neq.null',
  'has',
] as const;

export type FilterOperator = (typeof filterOperators)[number];

export const isFilterOperator = (value: string): value is FilterOperator =>
  filterOperators.some((operator) => operator === value);

export const emptyTests: readonly FilterOperator[] = ['eq.null', 'neq.null'];

export const takesNoValue = (operator: FilterOperator) =>
  emptyTests.includes(operator);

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
