// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RowAction } from '../../datasets/ui/tableView/types';
import { chartsLocation } from '../../timeseries/chartsRoute';
import { PlacedSeries } from '../../timeseries/placement';
import { seriesInfo, toPlaced } from '../../timeseries/seriesInfo';
import { fetchStationLatest } from '../../timeseries/timeseriesApi';
import { parseSeriesKey, seriesKey } from '../../timeseries/seriesKey';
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

// The series of a station the charts can draw: its number and text series
export const stationChartSeries = async (stype: string, scode: string) =>
  (await fetchStationLatest(stype, scode)).flatMap(
    (summary) => toPlaced(seriesInfo(summary.ref, summary)) ?? []
  );

export const stationChartsLocation = async (stype: string, scode: string) =>
  chartsLocation(await stationChartSeries(stype, scode));

// Every number and text series of the station; the charts take the first ones
export const showStationInCharts: RowAction = {
  labelKey: 'viewers.timeseries.rowActions.showInCharts',
  async run(row) {
    const { stype, scode } = stationOf(row);
    return stationChartsLocation(stype, scode);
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

// A series of the series table; a JSON series is drawn by its leaves
export const showSeriesInCharts: RowAction = {
  labelKey: 'viewers.timeseries.rowActions.showSeriesInCharts',
  async run(row) {
    const { key, kind, value, placed } = row as SeriesRow;
    const ref = parseSeriesKey(key);
    const series: PlacedSeries[] =
      placed != null
        ? [placed]
        : kind === 'json' && ref != null
          ? listLeaves([value]).leaves.map((leaf) => ({
              key: seriesKey({ ...ref, leaf: leaf.path }),
              kind: leaf.kind,
              unit: '',
            }))
          : [];
    return chartsLocation(series);
  },
};
