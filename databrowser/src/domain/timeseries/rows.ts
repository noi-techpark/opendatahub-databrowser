// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { parseZonedInstant } from './ranges';
import { SeriesRef, seriesKey } from './seriesKey';
import {
  detectValueKind,
  isForecast,
  ValueKind,
  valueAtPath,
} from './valueKinds';

// A row of /v2/flat/{stype}/{tname}/latest, the fields the databrowser reads
export interface LatestRow {
  stype?: string;
  scode: string;
  sname?: string;
  sorigin?: string;
  sactive?: boolean;
  savailable?: boolean;
  scoordinate?: { x?: number; y?: number; srid?: number } | null;
  smetadata?: Record<string, unknown> | null;
  tname: string;
  ttype?: string;
  tunit?: string;
  tdescription?: string;
  mperiod: number;
  mvalue?: unknown;
  mvalidtime?: string;
  _timestamp?: string;
}

// A row of a history request; with a leaf select the value is a flattened key
export type HistoryRow = Record<string, unknown> & { mvalidtime?: string };

export interface ApiPage<T> {
  offset: number;
  limit: number;
  data: T[];
}

export interface SeriesSummary {
  key: string;
  ref: SeriesRef;
  stationName?: string;
  stationActive?: boolean;
  stationAvailable?: boolean;
  origin?: string;
  coordinate?: { x: number; y: number };
  unit: string;
  description?: string;
  ttype?: string;
  forecast: boolean;
  kind?: ValueKind;
  value: unknown;
  validTime?: number;
}

export interface HistoryPoint {
  t: number;
  value: number | string;
}

// "2026-11-25 00:00:00.000+0000" to milliseconds; a time without a zone is
// refused
export const parseApiTime = (
  text: string | null | undefined
): number | undefined => (text ? parseZonedInstant(text.trim()) : undefined);

export const toSeriesSummary = (
  row: LatestRow & { stype: string }
): SeriesSummary => {
  const { x, y } = row.scoordinate ?? {};
  const ref: SeriesRef = {
    stype: row.stype,
    scode: row.scode,
    tname: row.tname,
    mperiod: row.mperiod,
  };
  return {
    key: seriesKey(ref),
    ref,
    stationName: row.sname,
    stationActive: row.sactive,
    stationAvailable: row.savailable,
    origin: row.sorigin,
    coordinate:
      typeof x === 'number' && typeof y === 'number' ? { x, y } : undefined,
    unit: row.tunit ?? '',
    description: row.tdescription,
    ttype: row.ttype,
    forecast: isForecast(row),
    kind: detectValueKind(row.mvalue),
    value: row.mvalue,
    validTime: parseApiTime(row.mvalidtime),
  };
};

// Scalar values of a history response in time order. A row without the value
// (a missing leaf path omits the field) or with a non-scalar one is skipped
export const parseHistoryRows = (
  rows: readonly HistoryRow[],
  leaf?: string
): HistoryPoint[] => {
  const field = leaf ? `mvalue.${leaf}` : 'mvalue';
  const points: HistoryPoint[] = [];
  for (const row of rows) {
    const t = parseApiTime(row.mvalidtime);
    const raw = field in row ? row[field] : valueAtPath(row, field);
    if (t == null) continue;
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      points.push({ t, value: raw });
    } else if (typeof raw === 'string') {
      points.push({ t, value: raw });
    } else if (typeof raw === 'boolean') {
      points.push({ t, value: String(raw) });
    }
  }
  return points.sort((a, b) => a.t - b.t);
};
