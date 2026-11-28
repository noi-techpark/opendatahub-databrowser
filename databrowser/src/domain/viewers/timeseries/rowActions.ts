// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RowAction } from '../../datasets/ui/tableView/types';
import { chartKey } from '../../timeseries/chartKey';
import { chartsLocation } from '../../timeseries/chartsRoute';
import { PlacedSeries } from '../../timeseries/placement';
import { loadSeriesDistribution } from '../../timeseries/seriesDistributions';
import { seriesInfo, toPlaced } from '../../timeseries/seriesInfo';
import { parseSeriesKey } from '../../timeseries/seriesKey';
import { fetchStationLatest } from '../../timeseries/timeseriesApi';
import { listLeaves } from '../../timeseries/valueKinds';
import { SeriesRow } from './series/seriesRows';

interface StationRow {
  stype?: string;
  scode?: string;
}

const stationOf = (row: unknown): { stype: string; scode: string } => {
  const { stype, scode } = (row ?? {}) as StationRow;
  if (!stype || !scode) {
    throw new Error('The row is not a station: it has no stype and scode');
  }
  return { stype, scode };
};

/**
 * The series of a station the charts can draw, its number and text series,
 * as series of the distribution that holds the station; none when no series
 * distribution (of the dataset, when given) holds it.
 */
export const stationChartSeries = async (station: {
  stype: string;
  scode: string;
  datasetId?: string;
}): Promise<PlacedSeries[]> => {
  const holder = await loadSeriesDistribution(station);
  if (holder == null) return [];
  return (await fetchStationLatest(holder.scope, station.scode)).flatMap(
    (summary) => toPlaced(seriesInfo(summary.ref, summary), holder.id) ?? []
  );
};

// Every number and text series of the station; the charts take the first ones
export const showStationInCharts: RowAction = {
  labelKey: 'viewers.timeseries.rowActions.showInCharts',
  async run(row) {
    return chartsLocation(await stationChartSeries(stationOf(row)));
  },
};

export const goToTimeseries: RowAction = {
  labelKey: 'viewers.timeseries.rowActions.goToTimeseries',
  async run(row, { recordLocation }) {
    if (recordLocation == null) {
      throw new Error('The table opens no record');
    }
    const location = recordLocation(stationOf(row).scode);
    return typeof location === 'string'
      ? `${location}#measurements`
      : { ...location, hash: '#measurements' };
  },
};

/**
 * A series of the series table, sent to the charts as a series of the
 * distribution that holds its station; a JSON series is drawn by its leaves.
 */
export const showSeriesInCharts = (
  holder: (scode: string) => Promise<string | undefined>
): RowAction => ({
  labelKey: 'viewers.timeseries.rowActions.showSeriesInCharts',
  async run(row) {
    const { key, kind, value, unit, stationCode } = row as SeriesRow;
    const ref = parseSeriesKey(key);
    const distribution = await holder(stationCode);
    if (ref == null || distribution == null) {
      throw new Error(`No distribution holds the series ${key}`);
    }
    const placed = (
      leafRef: typeof ref,
      leafKind: PlacedSeries['kind'],
      leafUnit: string
    ): PlacedSeries => ({
      key: chartKey(distribution, leafRef),
      distribution,
      kind: leafKind,
      unit: leafUnit,
    });
    const series: PlacedSeries[] =
      kind === 'json'
        ? listLeaves([value]).leaves.map((leaf) =>
            placed({ ...ref, leaf: leaf.path }, leaf.kind, '')
          )
        : kind === 'number' || kind === 'string'
          ? [placed(ref, kind, unit)]
          : [];
    return chartsLocation(series);
  },
});

// The actions a station list view names in `rowActions`
export const timeseriesRowActions: Readonly<Record<string, RowAction>> = {
  'timeseries.showInCharts': showStationInCharts,
  'timeseries.goToTimeseries': goToTimeseries,
};
