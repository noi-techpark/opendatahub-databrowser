// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios from 'axios';
import { domainWithOpenApiDocument } from '../openApi/domain';
import { NumberPoint } from './decimate';
import { checkRange, TimeRange } from './ranges';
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
import {
  TimeseriesQuotaError,
  TimeseriesRequestError,
  toTimeseriesError,
} from './timeseriesErrors';

// Mobility requests carry no bearer: apiAuth adds one only for tourism
const client = axios.create();

const flatUrl = `${domainWithOpenApiDocument.mobility.baseUrl}/v2/flat`;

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
  stype: string;
  filters?: LatestFilters;
  // A filter of the API's own language, read as it is and and-ed with the
  // filters
  where?: string;
  // Zero based; the API counts nothing, so there is no total
  offset?: number;
  // -1 reads every row
  limit?: number;
}

const quote = (value: string) =>
  `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

// sname.ire is a regular expression, the search text is not
const escapeRegExp = (text: string) =>
  text.replace(/[\\^$.|?*+()[\]{}]/g, '\\$&');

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

const queryString = (params: Record<string, string | number | undefined>) => {
  const parts = Object.entries(params)
    .filter(([, value]) => value != null)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

export const latestUrl = ({
  stype,
  filters = {},
  where,
  offset = 0,
  limit = DEFAULT_PAGE_SIZE,
}: LatestQuery): string => {
  const types = filters.types?.length
    ? filters.types.map(encodeURIComponent).join(',')
    : '*';
  return `${flatUrl}/${encodeURIComponent(stype)}/${types}/latest${queryString({
    where: andWhere(whereClause(filters), where),
    limit,
    offset: offset > 0 ? offset : undefined,
  })}`;
};

export const stationLatestUrl = (stype: string, scode: string): string =>
  latestUrl({ stype, filters: { stations: [scode] }, limit: -1 });

// One series: the station and the period are conditions, so two periods of one
// data type never mix. The default limit of 200 would cut a day short
export const historyUrl = (ref: SeriesRef, range: TimeRange): string => {
  const where = `and(scode.eq.${quote(ref.scode)},mperiod.eq.${ref.mperiod})`;
  const select = ref.leaf
    ? `mvalidtime,mvalue.${ref.leaf}`
    : 'mvalidtime,mvalue';
  const from = new Date(range.from).toISOString();
  const to = new Date(range.to).toISOString();
  return `${flatUrl}/${encodeURIComponent(ref.stype)}/${encodeURIComponent(
    ref.tname
  )}/${from}/${to}${queryString({ where, select, limit: -1 })}`;
};

// The values of one data type of several stations over a range, every
// period of it: the caller keeps the period it draws
export const sparklineUrl = (
  stype: string,
  scodes: readonly string[],
  tname: string,
  range: TimeRange
): string =>
  `${flatUrl}/${encodeURIComponent(stype)}/${encodeURIComponent(tname)}/${new Date(
    range.from
  ).toISOString()}/${new Date(range.to).toISOString()}${queryString({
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
    rows: summarise(query.stype, page.data),
    offset: page.offset,
    limit: page.limit,
    hasMore: page.limit > 0 && page.data.length >= page.limit,
  };
};

export const fetchStationLatest = async (
  stype: string,
  scode: string,
  signal?: AbortSignal
): Promise<SeriesSummary[]> =>
  summarise(
    stype,
    (await get<ApiPage<LatestRow>>(stationLatestUrl(stype, scode), signal)).data
  );

const refuseRange = (range: TimeRange) => {
  const check = checkRange(range);
  if (!check.ok) {
    throw check.reason === 'too-long'
      ? new TimeseriesQuotaError('range-too-long')
      : new TimeseriesRequestError('invalid-range');
  }
};

// The response as the API sends it. A range over 5 days is refused here, as
// the API would answer 429 anyway; the cap also bounds limit=-1 to the rows
// of 5 days of one series
export const fetchHistoryPage = async (
  ref: SeriesRef,
  range: TimeRange,
  signal?: AbortSignal
): Promise<ApiPage<HistoryRow>> => {
  refuseRange(range);
  return get<ApiPage<HistoryRow>>(historyUrl(ref, range), signal);
};

export const fetchHistory = async (
  ref: SeriesRef,
  range: TimeRange,
  signal?: AbortSignal
): Promise<HistoryPoint[]> =>
  parseHistoryRows((await fetchHistoryPage(ref, range, signal)).data, ref.leaf);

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
  stype: string,
  tname: string,
  range: TimeRange,
  scodes: readonly string[],
  signal?: AbortSignal
): Promise<Map<string, Sparkline | null>> => {
  refuseRange(range);
  const page = await get<ApiPage<SparklineRow>>(
    sparklineUrl(stype, scodes, tname, range),
    signal
  );
  const rowsOf = new Map<string, SparklineRow[]>(
    scodes.map((scode) => [scode, []])
  );
  for (const row of page.data) {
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
export const fetchDataTypes = async (
  stype: string,
  signal?: AbortSignal
): Promise<DataTypeOption[]> => {
  const page = await get<ApiPage<{ tname?: string; tdescription?: string }>>(
    `${flatUrl}/${encodeURIComponent(stype)}/*/latest${queryString({
      select: 'tname,tdescription',
      limit: -1,
    })}`,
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
