// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { pickLocalized } from '../../../catalog/localized';
import { providerNamesOf } from '../../../catalog/providers';
import type {
  CatalogLifecycle,
  DistributionSummary,
} from '../../../catalog/types';
import { seriesDistributionsOf } from '../../seriesDistributions';
import { fixedWhereMatcher, type RowMatcher } from './fixedWhere';

/**
 * A distribution of the catalog whose records are series, as the picker
 * names and filters by it: its station type, its title, the providers it
 * lists, and the fixed `where` of its access URL that cuts the station type
 * to its origins (ADR 0042 of the catalog).
 */
export interface SeriesSource {
  id: string;
  stype: string;
  title: string;
  provider: string;
  lifecycle: CatalogLifecycle;
  where?: string;
  matches: RowMatcher;
}

// A distribution whose fixed query the browser cannot read is never chosen
const never: RowMatcher = () => false;
const always: RowMatcher = () => true;

const fixedWhereOf = (fixed: Record<string, string | string[]>) => {
  const where = fixed.where;
  return Array.isArray(where) ? where[0] : where;
};

export const seriesSourcesOf = (
  summaries: readonly DistributionSummary[],
  locale: string
): SeriesSource[] => {
  const summaryOf = new Map(summaries.map((s) => [s.id, s]));
  return seriesDistributionsOf(summaries)
    .flatMap(({ id, scope }) => {
      const summary = summaryOf.get(id);
      if (summary == null) return [];
      const where = fixedWhereOf(scope.fixed);
      const title = pickLocalized(summary.title, locale) ?? id;
      const providers = providerNamesOf(summary.providers).join(', ');
      return [
        {
          id,
          stype: scope.stype,
          title,
          provider: providers || title,
          lifecycle: summary.lifecycle,
          where,
          matches: where == null ? always : (fixedWhereMatcher(where) ?? never),
        },
      ];
    })
    .sort(
      (a, b) => a.stype.localeCompare(b.stype) || a.title.localeCompare(b.title)
    );
};

const PREFERENCE: readonly CatalogLifecycle[] = [
  'supported',
  'beta',
  'deprecated',
  'retired',
];

/** The fields of a station a fixed `where` of a distribution may name. */
export interface SourceRow {
  stype: string;
  scode?: string;
  sorigin?: string;
  sactive?: boolean;
}

/**
 * The distribution that holds a station. When two claim it, as a deprecated
 * one and its successor can, the one further along its lifecycle wins, so the
 * choice never depends on the order of the list.
 */
export const resolveSource = (
  sources: readonly SeriesSource[],
  row: SourceRow
): SeriesSource | undefined =>
  sources
    .filter(
      (source) => source.stype === row.stype && source.matches({ ...row })
    )
    .sort(
      (a, b) =>
        PREFERENCE.indexOf(a.lifecycle) - PREFERENCE.indexOf(b.lifecycle) ||
        a.id.localeCompare(b.id)
    )[0];

/** The station types of the sources, once each, sorted. */
export const stationTypesOf = (sources: readonly SeriesSource[]): string[] =>
  [...new Set(sources.map((s) => s.stype))].sort((a, b) => a.localeCompare(b));
