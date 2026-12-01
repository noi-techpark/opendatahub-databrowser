// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  andWhere,
  equals,
  matchText,
  type LatestQuery,
  type StationQuery,
} from '../../timeseriesApi';
import type { SeriesSummary } from '../../rows';
import type { BrowseFilters, StationTarget } from './addSeriesUrlState';
import type { SeriesSource } from './seriesSources';

const ANY_TYPE = '*';

// One page of stations; the API counts nothing, so a full page only says
// that another may follow
export const PAGE_SIZE = 50;

// The pages of the series of one data type, 1000 rows each. Sizes are of
// the response the API sends, uncompressed (what the browser parses) and
// gzipped (what it transfers), as data.md of the design records them:
// - with numbers or text a page holds the values: 300 to 420 KB
//   uncompressed and 19 to 31 KB gzipped, all series of all but 13 data
//   types;
// - with JSON it holds none, as a JSON series is listed whole and its parts
//   are chosen in its station: 293 KB for the 808 rows of
//   predictedForecastedOccupancy, against 3.05 MB with values, and 13 KB for
//   the 36 of free-bike-status, against 5.2 MB.
// The API cannot order by time, so the panel reads on while none read is
// fresh
export const SERIES_PAGE_SIZE = 1000;

// Rows read to tell the kind of a data type's values: a series may have no
// value, so one row alone could read a JSON type as one of numbers. A type
// with no value in its first three rows still reads as not JSON, and lists
// its series with their values
const VALUE_KIND_ROWS = 3;

/** The few values of a data type that tell their kind. */
export const valueKindQuery = (tname: string): LatestQuery => ({
  scope: { stype: ANY_TYPE, fixed: {} },
  filters: { types: [tname] },
  select: ['mvalue'],
  limit: VALUE_KIND_ROWS,
});

/** Whether values are JSON, by the first that is there. */
export const holdsJson = (rows: readonly SeriesSummary[]): boolean =>
  rows.find((row) => row.value != null)?.kind === 'json';

// A shorter text would match most of the 125,000 stations
export const MIN_SEARCH_LENGTH = 2;

// What every series row of the panel carries; never the station metadata
export const SERIES_FIELDS = [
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

/** The chosen distributions that the station type filter leaves. */
export const chosenSources = (
  filters: BrowseFilters,
  sources: readonly SeriesSource[]
): SeriesSource[] =>
  sources.filter(
    (s) =>
      filters.distributions.includes(s.id) &&
      (filters.stype == null || s.stype === filters.stype)
  );

// A distribution's own records: its station type, cut by its fixed where
const sourceClause = (source: SeriesSource) =>
  andWhere(equals('stype', source.stype), source.where) as string;

interface Scope {
  stype: string;
  where?: string;
}

// The station type goes into the path, where the API reads it cheapest; the
// distributions and the inactive stations are conditions
const scopeOf = (
  filters: BrowseFilters,
  sources: readonly SeriesSource[]
): Scope => {
  const chosen = chosenSources(filters, sources);
  const clauses = chosen.map(sourceClause);
  return {
    stype: filters.stype ?? ANY_TYPE,
    where: andWhere(
      filters.showInactive ? undefined : 'sactive.eq.true',
      clauses.length > 1 ? `or(${clauses.join(',')})` : clauses[0]
    ),
  };
};

/** The text a station search applies: none below two characters. */
export const searchText = (text: string | undefined): string | undefined => {
  const trimmed = text?.trim() ?? '';
  return trimmed.length >= MIN_SEARCH_LENGTH ? trimmed : undefined;
};

/**
 * The stations matching a text by name or code, within the filters. Without
 * a text of two characters or a station type or distribution to list, there
 * is nothing to ask.
 */
export const stationSearchQuery = (
  text: string | undefined,
  filters: BrowseFilters,
  sources: readonly SeriesSource[]
): Omit<StationQuery, 'offset'> | undefined => {
  const search = searchText(text);
  const narrowed =
    filters.stype != null || chosenSources(filters, sources).length > 0;
  if (search == null && !narrowed) return undefined;
  const scope = scopeOf(filters, sources);
  return {
    stype: scope.stype,
    where: andWhere(
      search == null ? undefined : matchText(['sname', 'scode'], search),
      scope.where
    ),
    limit: PAGE_SIZE,
  };
};

/** Every series of one station, whatever the filters. */
export const stationSeriesQuery = (station: StationTarget): LatestQuery => ({
  scope: { stype: station.stype, fixed: {} },
  where: equals('scode', station.scode),
  select: SERIES_FIELDS,
  limit: -1,
});

/** The stations with a series of one data type, within the filters. */
export const dataTypeStationsQuery = (
  tname: string,
  stationFilter: string | undefined,
  filters: BrowseFilters,
  sources: readonly SeriesSource[],
  // Whether the values are JSON, which are not read
  json: boolean
): Omit<LatestQuery, 'offset'> => {
  const scope = scopeOf(filters, sources);
  const text = stationFilter?.trim();
  return {
    scope: { stype: scope.stype, fixed: {} },
    filters: { types: [tname] },
    where: andWhere(
      text ? matchText(['sname', 'scode'], text) : undefined,
      scope.where
    ),
    select: json
      ? SERIES_FIELDS.filter((field) => field !== 'mvalue')
      : SERIES_FIELDS,
    limit: SERIES_PAGE_SIZE,
  };
};
