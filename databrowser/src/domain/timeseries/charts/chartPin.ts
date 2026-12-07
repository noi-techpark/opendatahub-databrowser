// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  ChartPayload,
  ChartPinRange,
  ChartPinSeries,
} from '@/domain/pin/pinLink';
import type { RangeSelection, TimeRange } from '../ranges';
import type { SeriesInfo } from '../seriesInfo';

const PIN_PRESETS = ['24h', '3d', '5d'] as const;

const TITLE_MAX_CHARS = 80;

/** What a chart gives to the pin: its series as the console can draw them. */
export interface ChartPinned {
  series: ChartPinSeries[];
  // Data types of the series, once each, for the title of the pin
  labels: string[];
}

/**
 * A series of the page as the console addresses it. A leaf of a JSON series
 * has no address there, and a series no dataset of the catalog holds has
 * none to name; both stay out of the pin.
 */
export const pinSeries = (
  info: SeriesInfo,
  catalogDataset: string | undefined
): ChartPinSeries | undefined =>
  catalogDataset == null || info.ref.leaf != null
    ? undefined
    : {
        dataset: catalogDataset,
        stationType: info.ref.stype,
        station: info.ref.scode,
        dataType: info.ref.tname,
        period: info.ref.mperiod,
      };

// A preset the console knows stays a preset, so the pin follows the clock;
// every other window, a custom one or one reaching past now, is pinned as the
// two moments it spans
export const pinRange = (
  selection: RangeSelection,
  range: TimeRange
): ChartPinRange => {
  if (selection.kind === 'preset') {
    const preset = PIN_PRESETS.find((id) => id === selection.id);
    if (preset != null) return { preset };
  }
  return {
    from: new Date(range.from).toISOString(),
    to: new Date(range.to).toISOString(),
  };
};

const pinTitle = (labels: readonly string[]): string | undefined => {
  const title = labels.join(', ');
  if (title === '') return undefined;
  return title.length > TITLE_MAX_CHARS
    ? `${title.slice(0, TITLE_MAX_CHARS - 1)}…`
    : title;
};

/** The payload of a chart's pin, or undefined when it has no series to pin. */
export const chartPinPayload = (
  pinned: ChartPinned,
  selection: RangeSelection,
  range: TimeRange
): ChartPayload | undefined => {
  if (pinned.series.length === 0) return undefined;
  const title = pinTitle(pinned.labels);
  return {
    ...(title != null && { title }),
    range: pinRange(selection, range),
    series: pinned.series,
  };
};
