// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { chartKey } from './chartKey';
import { PlacedSeries } from './placement';
import { SeriesSummary } from './rows';
import { baseRef, parseSeriesKey, SeriesRef, seriesKey } from './seriesKey';
import { detectValueKind, valueAtPath, ValueKind } from './valueKinds';

// What the pages show of a series or a leaf, read from the latest value of
// its series; a leaf takes its value and kind from the path in that value
export interface SeriesInfo {
  key: string;
  ref: SeriesRef;
  // The data type, with the path of a leaf: "Plug states › plugs.1.status"
  label: string;
  dataType: string;
  stationName?: string;
  stationActive?: boolean;
  // The API gives one unit per data type, so a leaf has none
  unit: string;
  // Unknown until the latest value is read
  kind?: ValueKind;
  forecast: boolean;
  value: unknown;
  validTime?: number;
}

export const dataTypeLabel = (summary: {
  description?: string;
  ref: SeriesRef;
}): string => summary.description?.trim() || summary.ref.tname;

export const seriesInfo = (
  ref: SeriesRef,
  summary?: SeriesSummary
): SeriesInfo => {
  const dataType = summary == null ? ref.tname : dataTypeLabel(summary);
  const value =
    ref.leaf == null ? summary?.value : valueAtPath(summary?.value, ref.leaf);
  return {
    key: seriesKey(ref),
    ref,
    label: ref.leaf == null ? dataType : `${dataType} › ${ref.leaf}`,
    dataType,
    stationName: summary?.stationName,
    stationActive: summary?.stationActive,
    unit: ref.leaf == null ? (summary?.unit ?? '') : '',
    kind: summary == null ? undefined : detectValueKind(value),
    forecast: summary?.forecast ?? false,
    value,
    validTime: summary?.validTime,
  };
};

// Only numbers and text are drawn; a JSON series is drawn by its leaves
export const toPlaced = (
  info: SeriesInfo,
  catalogDataset: string
): PlacedSeries | undefined =>
  info.kind === 'number' || info.kind === 'string'
    ? {
        key: chartKey(catalogDataset, info.ref),
        catalogDataset,
        kind: info.kind,
        unit: info.unit,
      }
    : undefined;

export type PeriodUnit = 'd' | 'h' | 'min' | 's';

const UNITS: [number, PeriodUnit][] = [
  [86_400, 'd'],
  [3_600, 'h'],
  [60, 'min'],
];

// Seconds between two values in the largest whole unit: 300 is 5 min
export const periodParts = (
  seconds: number
): { count: number; unit: PeriodUnit } => {
  const unit = UNITS.find(([size]) => seconds >= size && seconds % size === 0);
  return unit == null
    ? { count: seconds, unit: 's' }
    : { count: seconds / unit[0], unit: unit[1] };
};

export type ReadStation = (scode: string) => Promise<SeriesSummary[]>;

// The drawable series among keys, in their order, each as a series of the
// dataset that holds its station; a station no dataset holds is
// left out. A key whose series is not in `known` is looked up in the latest
// values of its station, read once per station
export const placedSeriesOf = async (
  keys: readonly string[],
  known: ReadonlyMap<string, SeriesSummary>,
  readStation: ReadStation,
  holderOf: (scode: string) => string | undefined
): Promise<PlacedSeries[]> => {
  const refs = keys
    .map(parseSeriesKey)
    .filter((ref): ref is SeriesRef => ref != null);
  const summaries = new Map(known);
  const missing = new Set<string>();
  for (const ref of refs) {
    if (!summaries.has(seriesKey(baseRef(ref)))) missing.add(ref.scode);
  }
  const read = await Promise.all([...missing].map(readStation));
  for (const summary of read.flat()) summaries.set(summary.key, summary);
  return refs.flatMap((ref) => {
    const catalogDataset = holderOf(ref.scode);
    const placed =
      catalogDataset == null
        ? undefined
        : toPlaced(
            seriesInfo(ref, summaries.get(seriesKey(baseRef(ref)))),
            catalogDataset
          );
    return placed == null ? [] : [placed];
  });
};
