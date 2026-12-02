// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios from 'axios';
import type { NumberPoint } from 'opendatahub-vue-design';
import { withBearer } from '../api/bearer';
import { dataApiBearer, sendsDataApiBearer } from '../auth/dataApiSession';
import { adapterForFamily } from '../catalog/adapters';
import { mergeFixedQuery } from '../catalog/fixedQuery';
import { domainWithOpenApiDocument } from '../openApi/domain';
import {
  checkRange,
  rangeLimit,
  rangeWindows,
  SIGNED_IN_WINDOW_DAYS,
  TimeRange,
} from './ranges';
import {
  ApiPage,
  HistoryPoint,
  HistoryRow,
  LatestRow,
  parseHistoryRows,
  SeriesSummary,
  toSeriesSummary,
} from './rows';
import { SeriesRef } from './seriesKey';
import { SeriesScope } from './seriesScope';
import {
  TimeseriesQuotaError,
  TimeseriesRequestError,
  toTimeseriesError,
} from './timeseriesErrors';

const flatUrl = `${domainWithOpenApiDocument.mobility.baseUrl}/v2/flat`;

const client = withBearer(
  axios.create(),
  [new URL(flatUrl).origin],
  dataApiBearer
);

const DEFAULT_PAGE_SIZE = 200;

export interface LatestFilters {
  // Data type names; all when empty
  types?: string[];
  // Station codes
  stations?: string[];
  periods?: number[];
  // Case-insensitive text found in the station name
  q?: string;
  active?: boolean;
  // true: ttype Forecast only, false: everything else, a missing ttype included
  forecast?: boolean;
}

export interface LatestQuery {
  scope: SeriesScope;
  filters?: LatestFilters;
  // A filter of the API's own language, read as it is and and-ed with the
  // filters
  where?: string;
  // Zero based; the API counts nothing, so there is no total
  offset?: number;
  // -1 reads every row
  limit?: number;
  // The fields each row carries; all, metadata included, when unset
  select?: readonly string[];
}

const quote = (value: string) =>
  `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

// sname.ire is a regular expression, the search text is not
const escapeRegExp = (text: string) =>
  text.replace(/[\\^$.|?*+()[\]{}]/g, '\\$&');

/** A field equal to a text. */
export const equals = (field: string, value: string): string =>
  `${field}.eq.${quote(value)}`;

/** Case-insensitive text found in any of the fields. */
export const matchText = (fields: readonly string[], text: string): string => {
  const pattern = quote(escapeRegExp(text.trim()));
  const clauses = fields.map((field) => `${field}.ire.${pattern}`);
  return clauses.length === 1 ? clauses[0] : `or(${clauses.join(',')})`;
};

// and() of the clauses that are set, a single one bare
export const andWhere = (
  ...clauses: (string | undefined)[]
): string | undefined => {
  const set = clauses.filter((c): c is string => c != null && c !== '');
  if (set.length === 0) return undefined;
  return set.length === 1 ? set[0] : `and(${set.join(',')})`;
};

export const whereClause = (
  filters: LatestFilters = {}
): string | undefined => {
  const clauses: string[] = [];
  if (filters.stations?.length) {
    clauses.push(`scode.in.(${filters.stations.map(quote).join(',')})`);
  }
  if (filters.periods?.length) {
    clauses.push(`mperiod.in.(${filters.periods.join(',')})`);
  }
  if (filters.q?.trim()) {
    clauses.push(`sname.ire.${quote(escapeRegExp(filters.q.trim()))}`);
  }
  if (filters.active != null) {
    clauses.push(`sactive.eq.${filters.active}`);
  }
  if (filters.forecast != null) {
    // neq alone drops the rows without a ttype
    clauses.push(
      filters.forecast
        ? `ttype.eq.${quote('Forecast')}`
        : `or(ttype.eq.null,ttype.neq.${quote('Forecast')})`
    );
  }
  return andWhere(...clauses);
};

const { combinableParameters } = adapterForFamily('timeseries');

// The request's own parameters within the scope: every key of the fixed
// query holds, and a filter of the API's own language narrows it. The fixed
// query wins any other key both set
const scopedQuery = (
  scope: SeriesScope,
  params: Record<string, string | number | undefined>
) => {
  const own = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) =>
      value == null ? [] : [[key, String(value)]]
    )
  );
  const { query } = mergeFixedQuery(own, scope.fixed, combinableParameters);
  const parts = Object.entries(query).flatMap(([key, value]) =>
    (Array.isArray(value) ? value : [value]).flatMap((v) =>
      v == null ? [] : [`${key}=${encodeURIComponent(v)}`]
    )
  );
  return parts.length ? `?${parts.join('&')}` : '';
};

const typePath = (stype: string) => `${flatUrl}/${encodeURIComponent(stype)}`;

export const latestUrl = ({
  scope,
  filters = {},
  where,
  offset = 0,
  limit = DEFAULT_PAGE_SIZE,
  select,
}: LatestQuery): string => {
  const types = filters.types?.length
    ? filters.types.map(encodeURIComponent).join(',')
    : '*';
  return `${typePath(scope.stype)}/${types}/latest${scopedQuery(scope, {
    where: andWhere(whereClause(filters), where),
    select: select?.join(','),
    limit,
    offset: offset > 0 ? offset : undefined,
  })}`;
};

export const stationLatestUrl = (scope: SeriesScope, scode: string): string =>
  latestUrl({ scope, filters: { stations: [scode] }, limit: -1 });

// One row of the station inventory within the scope, its code alone
export const stationUrl = (scope: SeriesScope, scode: string): string =>
  `${typePath(scope.stype)}${scopedQuery(scope, {
    where: whereClause({ stations: [scode] }),
    select: 'scode',
    limit: 1,
  })}`;

// One series: the station and the period are conditions, so two periods of one
// data type never mix. The default limit of 200 would cut a day short
export const historyUrl = (
  scope: SeriesScope,
  ref: SeriesRef,
  range: TimeRange
): string => {
  const where = `and(scode.eq.${quote(ref.scode)},mperiod.eq.${ref.mperiod})`;
  const select = ref.leaf
    ? `mvalidtime,mvalue.${ref.leaf}`
    : 'mvalidtime,mvalue';
  const from = new Date(range.from).toISOString();
  const to = new Date(range.to).toISOString();
  return `${typePath(ref.stype)}/${encodeURIComponent(
    ref.tname
  )}/${from}/${to}${scopedQuery(scope, { where, select, limit: -1 })}`;
};

/** A series without its station: what the stations of one request share. */
export type SeriesOfStations = Omit<SeriesRef, 'scode'>;

// One series of several stations at once; each row names its station
export const historyBatchUrl = (
  scope: SeriesScope,
  series: SeriesOfStations,
  scodes: readonly string[],
  range: TimeRange
): string => {
  const where = `and(scode.in.(${scodes.map(quote).join(',')}),mperiod.eq.${series.mperiod})`;
  const select = series.leaf
    ? `scode,mvalidtime,mvalue.${series.leaf}`
    : 'scode,mvalidtime,mvalue';
  const from = new Date(range.from).toISOString();
  const to = new Date(range.to).toISOString();
  return `${typePath(series.stype)}/${encodeURIComponent(
    series.tname
  )}/${from}/${to}${scopedQuery(scope, { where, select, limit: -1 })}`;
};

// What a latest row carries to describe its series; never the station
// metadata, which is most of a response without a select
export const SUMMARY_FIELDS = [
  'stype',
  'scode',
  'sname',
  'sorigin',
  'sactive',
  'tname',
  'tdescription',
  'tunit',
  'ttype',
  'mperiod',
  'mvalidtime',
  'mvalue',
] as const;

// The latest values of every series of several stations
export const stationsLatestUrl = (
  scope: SeriesScope,
  scodes: readonly string[]
): string =>
  latestUrl({
    scope,
    filters: { stations: [...scodes] },
    select: SUMMARY_FIELDS,
    limit: -1,
  });

// The values of one data type of several stations over a range, every
// period of it: the caller keeps the period it draws
export const sparklineUrl = (
  scope: SeriesScope,
  scodes: readonly string[],
  tname: string,
  range: TimeRange
): string =>
  `${typePath(scope.stype)}/${encodeURIComponent(tname)}/${new Date(
    range.from
  ).toISOString()}/${new Date(range.to).toISOString()}${scopedQuery(scope, {
    where: `scode.in.(${scodes.map(quote).join(',')})`,
    select: 'scode,mvalidtime,mvalue,mperiod',
    limit: -1,
  })}`;

const get = async <T>(url: string, signal?: AbortSignal): Promise<T> => {
  try {
    return (await client.get<T>(url, { signal })).data;
  } catch (err) {
    throw toTimeseriesError(err);
  }
};

export interface LatestPage {
  rows: SeriesSummary[];
  offset: number;
  limit: number;
  // No total exists: a full page may be followed by another
  hasMore: boolean;
}

const summarise = (stype: string, rows: LatestRow[]) =>
  rows.map((row) => toSeriesSummary({ ...row, stype: row.stype ?? stype }));

export const fetchLatest = async (
  query: LatestQuery,
  signal?: AbortSignal
): Promise<LatestPage> => {
  const page = await get<ApiPage<LatestRow>>(latestUrl(query), signal);
  return {
    rows: summarise(query.scope.stype, page.data),
    offset: page.offset,
    limit: page.limit,
    hasMore: page.limit > 0 && page.data.length >= page.limit,
  };
};

export const fetchStationLatest = async (
  scope: SeriesScope,
  scode: string,
  signal?: AbortSignal
): Promise<SeriesSummary[]> =>
  summarise(
    scope.stype,
    (await get<ApiPage<LatestRow>>(stationLatestUrl(scope, scode), signal)).data
  );

export const fetchHasStation = async (
  scope: SeriesScope,
  scode: string,
  signal?: AbortSignal
): Promise<boolean> =>
  (await get<ApiPage<unknown>>(stationUrl(scope, scode), signal)).data.length >
  0;

// The windows a history request asks, one after the other. A range over the
// limit of a person who is not signed in is refused here, as the API would
// answer 429 anyway; the limit also bounds limit=-1 to the rows of 5 days
const historyWindows = (range: TimeRange): TimeRange[] => {
  const signedIn = sendsDataApiBearer();
  const check = checkRange(range, rangeLimit(signedIn));
  if (!check.ok) {
    throw check.reason === 'too-long'
      ? new TimeseriesQuotaError('range-too-long')
      : new TimeseriesRequestError('invalid-range');
  }
  return signedIn ? rangeWindows(range, SIGNED_IN_WINDOW_DAYS) : [range];
};

// The rows of every window, oldest first. The windows are asked one after the
// other, so a batch of a long range holds one slot of the limiter, not more
const windowRows = async <T>(
  windows: readonly TimeRange[],
  urlOf: (window: TimeRange) => string,
  signal?: AbortSignal
): Promise<T[]> => {
  const pages: T[][] = [];
  for (const window of windows) {
    pages.push((await get<ApiPage<T>>(urlOf(window), signal)).data);
  }
  return pages.flat();
};

// The response as the API sends it; a range of several windows is one page
// of all their rows
export const fetchHistoryPage = async (
  scope: SeriesScope,
  ref: SeriesRef,
  range: TimeRange,
  signal?: AbortSignal
): Promise<ApiPage<HistoryRow>> => {
  const windows = historyWindows(range);
  if (windows.length === 1) {
    return get<ApiPage<HistoryRow>>(historyUrl(scope, ref, range), signal);
  }
  const data = await windowRows<HistoryRow>(
    windows,
    (window) => historyUrl(scope, ref, window),
    signal
  );
  return { offset: 0, limit: -1, data };
};

export const fetchHistory = async (
  scope: SeriesScope,
  ref: SeriesRef,
  range: TimeRange,
  signal?: AbortSignal
): Promise<HistoryPoint[]> =>
  parseHistoryRows(
    (await fetchHistoryPage(scope, ref, range, signal)).data,
    ref.leaf
  );

// Rows of several stations, split by the station that names them
const byStation = <T extends { scode?: unknown }>(
  scodes: readonly string[],
  rows: readonly T[]
): Map<string, T[]> => {
  const split = new Map<string, T[]>(scodes.map((scode) => [scode, []]));
  for (const row of rows) {
    if (typeof row.scode === 'string') split.get(row.scode)?.push(row);
  }
  return split;
};

/** The history of one series of several stations, by station. */
export const fetchHistoryBatch = async (
  scope: SeriesScope,
  series: SeriesOfStations,
  scodes: readonly string[],
  range: TimeRange,
  signal?: AbortSignal
): Promise<Map<string, HistoryPoint[]>> => {
  const rows = await windowRows<HistoryRow & { scode?: string }>(
    historyWindows(range),
    (window) => historyBatchUrl(scope, series, scodes, window),
    signal
  );
  return new Map(
    [...byStation(scodes, rows)].map(([scode, stationRows]) => [
      scode,
      parseHistoryRows(stationRows, series.leaf),
    ])
  );
};

/** The latest values of every series of several stations, by station. */
export const fetchStationsLatest = async (
  scope: SeriesScope,
  scodes: readonly string[],
  signal?: AbortSignal
): Promise<Map<string, SeriesSummary[]>> => {
  const page = await get<ApiPage<LatestRow>>(
    stationsLatestUrl(scope, scodes),
    signal
  );
  const summaries = summarise(scope.stype, page.data);
  return new Map(
    scodes.map((scode) => [
      scode,
      summaries.filter((summary) => summary.ref.scode === scode),
    ])
  );
};

export interface Sparkline {
  points: NumberPoint[];
  // Seconds between two values of the drawn period
  period: number;
}

type SparklineRow = HistoryRow & { scode?: string; mperiod?: number };

// The numbers of the smallest period; null without numbers
const toSparkline = (rows: readonly SparklineRow[]): Sparkline | null => {
  const periods = rows
    .map((row) => row.mperiod)
    .filter((p): p is number => typeof p === 'number' && p > 0);
  if (periods.length === 0) return null;
  const period = Math.min(...periods);
  const points = parseHistoryRows(
    rows.filter((row) => row.mperiod === period)
  ).filter((p): p is NumberPoint => typeof p.value === 'number');
  return points.length === 0 ? null : { points, period };
};

// The sparkline of each station in one request, null for a station without
// numbers
export const fetchSparklines = async (
  scope: SeriesScope,
  tname: string,
  range: TimeRange,
  scodes: readonly string[],
  signal?: AbortSignal
): Promise<Map<string, Sparkline | null>> => {
  const rows = await windowRows<SparklineRow>(
    historyWindows(range),
    (window) => sparklineUrl(scope, scodes, tname, window),
    signal
  );
  const rowsOf = new Map<string, SparklineRow[]>(
    scodes.map((scode) => [scode, []])
  );
  for (const row of rows) {
    if (row.scode != null) rowsOf.get(row.scode)?.push(row);
  }
  return new Map(
    [...rowsOf].map(([scode, rows]) => [scode, toSparkline(rows)])
  );
};

export interface DataTypeOption {
  tname: string;
  description?: string;
}

// Every data type the latest values of a station type carry, once each
export const dataTypesUrl = (scope: SeriesScope): string =>
  `${typePath(scope.stype)}/*/latest${scopedQuery(scope, {
    select: 'tname,tdescription',
    limit: -1,
  })}`;

export const fetchDataTypes = async (
  scope: SeriesScope,
  signal?: AbortSignal
): Promise<DataTypeOption[]> => {
  const page = await get<ApiPage<{ tname?: string; tdescription?: string }>>(
    dataTypesUrl(scope),
    signal
  );
  const types = new Map<string, DataTypeOption>();
  for (const { tname, tdescription } of page.data) {
    if (tname == null || types.has(tname)) continue;
    types.set(tname, { tname, description: tdescription || undefined });
  }
  return [...types.values()].sort((a, b) =>
    (a.description ?? a.tname).localeCompare(b.description ?? b.tname)
  );
};

/** A station as a search across station types lists it. */
export interface StationRow {
  stype: string;
  scode: string;
  sname?: string;
  sorigin?: string;
  sactive?: boolean;
}

export interface StationQuery {
  // A station type, or every one with '*'
  stype: string;
  where?: string;
  offset?: number;
  limit: number;
}

const STATION_FIELDS = ['stype', 'scode', 'sname', 'sorigin', 'sactive'];

export const stationsUrl = ({
  stype,
  where,
  offset = 0,
  limit,
}: StationQuery): string =>
  `${typePath(stype)}${scopedQuery(
    { stype, fixed: {} },
    {
      select: STATION_FIELDS.join(','),
      where,
      limit,
      offset: offset > 0 ? offset : undefined,
    }
  )}`;

export interface StationPage {
  rows: StationRow[];
  // No total exists: a full page may be followed by another
  hasMore: boolean;
}

export const fetchStations = async (
  query: StationQuery,
  signal?: AbortSignal
): Promise<StationPage> => {
  const page = await get<ApiPage<StationRow>>(stationsUrl(query), signal);
  return {
    rows: page.data,
    hasMore: page.limit > 0 && page.data.length >= page.limit,
  };
};

/** A data type as one station type carries it. */
export interface DataTypePair {
  stype: string;
  tname: string;
  tdescription?: string;
  tunit?: string;
  ttype?: string;
}

// Every (station type, data type) pair, one row each; about 600 rows and
// 75 KB, the whole vocabulary of data types
export const dataTypePairsUrl = (): string =>
  `${typePath('*')}/*${scopedQuery(
    { stype: '*', fixed: {} },
    { select: 'stype,tname,tdescription,tunit,ttype', limit: -1 }
  )}`;

export const fetchDataTypePairs = async (
  signal?: AbortSignal
): Promise<DataTypePair[]> =>
  (await get<ApiPage<DataTypePair>>(dataTypePairsUrl(), signal)).data;
