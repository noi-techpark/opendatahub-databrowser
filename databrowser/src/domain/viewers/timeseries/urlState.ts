// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  decodeLeaves,
  encodeLeaves,
  UrlParams,
} from '../../timeseries/chartsUrlState';
import {
  parseSelectionToken,
  RangeSelection,
  selectionToken,
} from '../../timeseries/ranges';
import { parseSeriesKey, seriesKey } from '../../timeseries/seriesKey';

// The keys of the timeseries bodies. The series list keeps the legacy
// `limit`, `offset` and `where` of the table it replaces; `select` stays in
// the address untouched, it picks fields, not records.
//
// Series list:  limit, offset, where, q, type, station, period, active, fc,
//               sel, ex
// Series table of a station detail: sel, ex
// Series page:  t, tab, lv

export const DEFAULT_LIMIT = 15;

export interface SeriesTableState {
  // Ticked series and leaves, sent to the charts
  selected: string[];
  // JSON series whose leaves are listed below them
  expanded: string[];
}

export interface SeriesListState extends SeriesTableState {
  // -1 reads every row, as the API does
  limit: number;
  offset: number;
  // A filter of the API's own language, kept as it was written
  where?: string;
  q?: string;
  types: string[];
  stations: string[];
  periods: number[];
  active?: boolean;
  forecast?: boolean;
}

export interface SeriesPageState {
  range?: RangeSelection;
  tab: 'chart' | 'json';
  leaves: string[];
}

type Query = Record<string, string | string[]>;

const all = (params: UrlParams, name: string): string[] => {
  const raw = params[name];
  return (Array.isArray(raw) ? raw : [raw]).filter(
    (value): value is string => typeof value === 'string' && value !== ''
  );
};

const first = (params: UrlParams, name: string) => all(params, name)[0];

const flag = (value: string | undefined) =>
  value === '1' ? true : value === '0' ? false : undefined;

const integer = (value: string | undefined) =>
  value != null && /^-?\d+$/.test(value) ? Number(value) : undefined;

// Series keys once each, in order; unreadable ones are dropped
const keyList = (value: string | undefined): string[] => {
  const keys = new Set<string>();
  for (const text of (value ?? '').split(',')) {
    const ref = parseSeriesKey(text);
    if (ref != null) keys.add(seriesKey(ref));
  }
  return [...keys];
};

export const decodeSeriesTable = (params: UrlParams): SeriesTableState => ({
  selected: keyList(first(params, 'sel')),
  expanded: keyList(first(params, 'ex')),
});

export const encodeSeriesTable = (state: SeriesTableState): Query => {
  const out: Query = {};
  if (state.selected.length > 0) out.sel = state.selected.join(',');
  if (state.expanded.length > 0) out.ex = state.expanded.join(',');
  return out;
};

export const decodeSeriesList = (params: UrlParams): SeriesListState => {
  const limit = integer(first(params, 'limit'));
  const offset = integer(first(params, 'offset'));
  return {
    ...decodeSeriesTable(params),
    limit: limit != null && (limit > 0 || limit === -1) ? limit : DEFAULT_LIMIT,
    offset: offset != null && offset > 0 ? offset : 0,
    where: first(params, 'where'),
    q: first(params, 'q'),
    types: all(params, 'type'),
    stations: all(params, 'station'),
    periods: (first(params, 'period') ?? '')
      .split(',')
      .map(integer)
      .filter((p): p is number => p != null && p > 0),
    active: flag(first(params, 'active')),
    forecast: flag(first(params, 'fc')),
  };
};

export const encodeSeriesList = (state: SeriesListState): Query => {
  const out: Query = encodeSeriesTable(state);
  if (state.limit !== DEFAULT_LIMIT) out.limit = String(state.limit);
  if (state.offset > 0) out.offset = String(state.offset);
  if (state.where) out.where = state.where;
  if (state.q) out.q = state.q;
  if (state.types.length > 0) out.type = state.types;
  if (state.stations.length > 0) out.station = state.stations;
  if (state.periods.length > 0) out.period = state.periods.join(',');
  if (state.active != null) out.active = state.active ? '1' : '0';
  if (state.forecast != null) out.fc = state.forecast ? '1' : '0';
  return out;
};

// The keys a series list owns; any other key of the address is kept
export const seriesListKeys = [
  'limit',
  'offset',
  'where',
  'q',
  'type',
  'station',
  'period',
  'active',
  'fc',
  'sel',
  'ex',
] as const;

export const decodeSeriesPage = (
  params: UrlParams,
  key: string
): SeriesPageState => {
  const range = parseSelectionToken(first(params, 't'));
  return {
    ...(range == null ? {} : { range }),
    tab: first(params, 'tab') === 'json' ? 'json' : 'chart',
    leaves: decodeLeaves(first(params, 'lv'), key),
  };
};

export const encodeSeriesPage = (state: SeriesPageState): Query => {
  const out: Query = {};
  const token = state.range == null ? null : selectionToken(state.range);
  if (token != null) out.t = token;
  if (state.tab === 'json') out.tab = 'json';
  const leaves = encodeLeaves(state.leaves);
  if (leaves != null) out.lv = leaves;
  return out;
};
