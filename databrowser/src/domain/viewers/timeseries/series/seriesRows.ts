// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { format } from 'date-fns';
import { DEFAULT_DATE_TIME_FORMAT } from '@/config/utils';
import { PlacedSeries } from '../../../timeseries/placement';
import { SeriesSummary } from '../../../timeseries/rows';
import {
  SeriesInfo,
  seriesInfo,
  toPlaced,
} from '../../../timeseries/seriesInfo';
import { listLeaves, ValueKind } from '../../../timeseries/valueKinds';

// One row of the series table: a series, or a leaf of a JSON series. The
// cells read its fields through the columns' object mappings
export interface SeriesRow {
  key: string;
  dataType: string;
  tname: string;
  leaf?: string;
  // Leaves of a JSON series
  leafCount?: number;
  expanded: boolean;
  forecast: boolean;
  stationName?: string;
  stationCode: string;
  stationType: string;
  stationActive?: boolean;
  kind?: ValueKind;
  kindText?: string;
  value: unknown;
  unit: string;
  validTime: string;
  // Seconds between two values
  mperiod: number;
  // Texts the table words: the period and the kind
  period?: string;
  // How the series joins a chart; absent for a JSON series
  placed?: PlacedSeries;
}

const toRow = (
  info: SeriesInfo,
  extra: Partial<SeriesRow> = {}
): SeriesRow => ({
  key: info.key,
  dataType: info.dataType,
  tname: info.ref.tname,
  leaf: info.ref.leaf,
  expanded: false,
  forecast: info.forecast,
  stationName: info.stationName,
  stationCode: info.ref.scode,
  stationType: info.ref.stype,
  stationActive: info.stationActive,
  kind: info.kind,
  value: info.value,
  unit: info.unit,
  validTime:
    info.validTime == null
      ? ''
      : format(info.validTime, DEFAULT_DATE_TIME_FORMAT),
  mperiod: info.ref.mperiod,
  placed: toPlaced(info),
  ...extra,
});

// The leaves of a JSON series, found in its latest value
export const leafRows = (summary: SeriesSummary): SeriesRow[] =>
  summary.kind !== 'json'
    ? []
    : listLeaves([summary.value]).leaves.map((leaf) =>
        toRow(seriesInfo({ ...summary.ref, leaf: leaf.path }, summary))
      );

// One row per series, the leaves of an expanded JSON series right below it
export const seriesRows = (
  summaries: readonly SeriesSummary[],
  expanded: ReadonlySet<string>
): SeriesRow[] =>
  summaries.flatMap((summary) => {
    const leaves = leafRows(summary);
    const open = leaves.length > 0 && expanded.has(summary.key);
    const row = toRow(seriesInfo(summary.ref, summary), {
      leafCount: summary.kind === 'json' ? leaves.length : undefined,
      expanded: open,
    });
    return open ? [row, ...leaves] : [row];
  });
