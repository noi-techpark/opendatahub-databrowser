// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { chartKey } from '../../chartKey';
import type { PlacedSeries } from '../../placement';
import type { SeriesSummary } from '../../rows';
import { seriesInfo, toPlaced, type SeriesInfo } from '../../seriesInfo';
import { seriesKey } from '../../seriesKey';
import { listLeaves } from '../../valueKinds';
import { freshnessOf, type Freshness } from './freshness';
import { resolveSource, type SeriesSource } from './seriesSources';

/** A series as the panel lists it, with what decides whether it can be added. */
export interface PickableSeries {
  // The chart key once its distribution is known, else the series key
  key: string;
  info: SeriesInfo;
  stationName: string;
  source?: SeriesSource;
  // Missing when the series cannot go on a chart: no distribution of the
  // catalog holds it, or it is JSON, which is drawn by its leaves
  placed?: PlacedSeries;
  // The station's own flag; it says nothing about freshness
  active: boolean;
  freshness: Freshness;
}

const pickable = (
  info: SeriesInfo,
  summary: SeriesSummary,
  source: SeriesSource | undefined,
  now: number
): PickableSeries => ({
  key: source == null ? info.key : chartKey(source.id, info.ref),
  info,
  stationName: summary.stationName || summary.ref.scode,
  source,
  placed: source == null ? undefined : toPlaced(info, source.id),
  active: summary.stationActive !== false,
  freshness: freshnessOf(summary.validTime, now),
});

/**
 * The series of latest rows, each with the distribution that holds it,
 * resolved from its station type and origin. A JSON series is listed by its
 * leaves, the parts a chart draws.
 */
export const pickableSeriesOf = (
  summaries: readonly SeriesSummary[],
  sources: readonly SeriesSource[],
  now: number
): PickableSeries[] =>
  summaries.flatMap((summary) => {
    const source = resolveSource(sources, {
      stype: summary.ref.stype,
      scode: summary.ref.scode,
      sorigin: summary.origin,
      sactive: summary.stationActive,
    });
    const info = seriesInfo(summary.ref, summary);
    if (info.kind !== 'json') return [pickable(info, summary, source, now)];
    return listLeaves([summary.value]).leaves.map((leaf) =>
      pickable(
        seriesInfo({ ...summary.ref, leaf: leaf.path }, summary),
        summary,
        source,
        now
      )
    );
  });

/** Whether a series is on the charts already, named with or without its distribution. */
export const isShown = (
  series: PickableSeries,
  shownSeriesKeys: ReadonlySet<string>
): boolean => shownSeriesKeys.has(seriesKey(series.info.ref));

/** The series of one station: fresh before stale, then by name and period. */
export const sortStationSeries = (
  series: readonly PickableSeries[]
): PickableSeries[] =>
  [...series].sort(
    (a, b) =>
      Number(a.freshness.stale) - Number(b.freshness.stale) ||
      a.info.label.localeCompare(b.info.label) ||
      a.info.ref.mperiod - b.info.ref.mperiod
  );

export interface StationTypeGroup {
  stype: string;
  series: PickableSeries[];
}

/**
 * Series grouped by station type, the types in name order and in each group
 * the fresh series before the stale, then by station name. The API cannot
 * order by time, and its own order starts with stations long silent.
 */
export const groupByStationType = (
  series: readonly PickableSeries[]
): StationTypeGroup[] => {
  const groups = new Map<string, PickableSeries[]>();
  for (const s of series) {
    const group = groups.get(s.info.ref.stype) ?? [];
    group.push(s);
    groups.set(s.info.ref.stype, group);
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([stype, items]) => ({
      stype,
      series: items.sort(
        (a, b) =>
          Number(a.freshness.stale) - Number(b.freshness.stale) ||
          a.stationName.localeCompare(b.stationName)
      ),
    }));
};
