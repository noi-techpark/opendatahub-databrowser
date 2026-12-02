// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ChartGaps, ChartSeries } from 'opendatahub-vue-design';
import { chartGaps } from '../chartGaps';
import { ChartsState } from '../chartsUrlState';
import { pinSeries, type ChartPinned } from './chartPin';
import { CsvSeries } from '../csv';
import { HistoryPoint } from '../rows';
import type { BatchRetry } from './useBatchedSeries';
import { SeriesInfo } from '../seriesInfo';
import { TimeseriesRequestError } from '../timeseriesErrors';

export interface RailCard {
  // The chart key on the page
  key: string;
  // The distribution that holds the series, once known
  distribution?: string;
  info: SeriesInfo;
  panelId: string;
  panelIndex: number;
  styleIndex: number;
}

export interface PanelView {
  id: string;
  index: number;
  units: string[];
  series: ChartSeries[];
  // Keys of the series hidden in the legend
  hidden: string[];
  showGaps: boolean;
  gaps: ChartGaps;
  csv: CsvSeries[];
  loading: boolean;
  // Every series failed: the chart shows this instead
  error?: string;
  // Some series failed, worded with their labels
  failed: string[];
  // JSON series, drawn only by their leaves
  notDrawn: string[];
  // Asks again for what failed, when something did
  retry?: () => void;
  // What failed is being asked again
  retrying: boolean;
  pinned: ChartPinned;
}

/** The history of one series as its query holds it. */
export interface SeriesHistory {
  isPending: boolean;
  isFetching?: boolean;
  error: unknown;
  data?: HistoryPoint[];
  // The request that holds it, when it failed
  retry?: BatchRetry;
}

/** What the panels and the rail are made of. */
export interface ChartsModel {
  panels: ChartsState['panels'];
  // Each chart key's place in the order of the page, which gives its style
  styleOf: Map<string, number>;
  infos: Map<string, SeriesInfo>;
  // Keys no distribution of the catalog holds
  homeless: Set<string>;
  historyOf: Map<string, SeriesHistory | undefined>;
  distributionOf: (key: string) => string | undefined;
  errorText: (error: unknown) => string;
}

const kindOf = (info: SeriesInfo, points: readonly HistoryPoint[]) =>
  info.kind ?? (typeof points[0]?.value === 'string' ? 'string' : 'number');

const toChartSeries = (
  key: string,
  info: SeriesInfo,
  points: readonly HistoryPoint[],
  styleIndex: number
): ChartSeries => {
  const base = {
    key,
    label: info.label,
    detail: info.stationName ?? info.ref.scode,
    forecast: info.forecast,
    period: info.ref.mperiod,
    styleIndex,
  };
  return kindOf(info, points) === 'string'
    ? {
        ...base,
        kind: 'string',
        points: points.filter(
          (p): p is { t: number; value: string } => typeof p.value === 'string'
        ),
      }
    : {
        ...base,
        kind: 'number',
        unit: info.unit,
        points: points.filter(
          (p): p is { t: number; value: number } => typeof p.value === 'number'
        ),
      };
};

const panelView = (
  model: ChartsModel,
  panel: ChartsState['panels'][number],
  index: number
): PanelView => {
  const view: PanelView = {
    id: panel.id,
    index,
    units: [],
    series: [],
    hidden: panel.hidden ?? [],
    showGaps: panel.showGaps === true,
    gaps: chartGaps(panel.showGaps === true),
    csv: [],
    loading: false,
    retrying: false,
    failed: [],
    notDrawn: [],
    pinned: { series: [], labels: [] },
  };
  const fail = (info: SeriesInfo, error: unknown) =>
    view.failed.push(
      `${info.label}, ${info.stationName ?? info.ref.scode}: ${model.errorText(error)}`
    );
  let lastError: unknown;
  // Series of one request fail together: each request is asked again once
  const retries = new Map<string, BatchRetry>();
  for (const key of panel.keys) {
    const info = model.infos.get(key);
    if (info == null) continue;
    const pinned = pinSeries(info, model.distributionOf(key));
    if (pinned != null) {
      view.pinned.series.push(pinned);
      if (!view.pinned.labels.includes(info.dataType)) {
        view.pinned.labels.push(info.dataType);
      }
    }
    if (model.homeless.has(key)) {
      lastError = new TimeseriesRequestError('no-distribution');
      fail(info, lastError);
      continue;
    }
    const history = model.historyOf.get(key);
    if (history == null) {
      if (info.kind === 'json') view.notDrawn.push(info.label);
      else view.loading = true;
      continue;
    }
    if (history.isPending || history.isFetching) view.loading = true;
    if (history.error != null) {
      lastError = history.error;
      fail(info, history.error);
      if (history.retry != null) retries.set(history.retry.id, history.retry);
      continue;
    }
    const points = history.data ?? [];
    const series = toChartSeries(
      key,
      info,
      points,
      model.styleOf.get(key) ?? 0
    );
    view.series.push(series);
    if (series.kind === 'number' && !view.units.includes(series.unit)) {
      view.units.push(series.unit);
    }
    view.csv.push({
      key,
      label: info.label,
      station: info.stationName,
      unit: info.unit,
      points,
    });
  }
  if (retries.size > 0) {
    view.retry = () => retries.forEach((retry) => retry.run());
    view.retrying = [...retries.values()].some((r) => r.isFetching);
  }
  if (view.series.length === 0 && lastError != null) {
    view.error = model.errorText(lastError);
    view.failed = [];
  }
  return view;
};

/** Each panel with the series it draws, its units, its CSV and what failed. */
export const panelViews = (model: ChartsModel): PanelView[] =>
  model.panels.map((panel, index) => panelView(model, panel, index));

/** A card on the rail for each series of the page, in its panel's order. */
export const railCards = (model: ChartsModel): RailCard[] =>
  model.panels.flatMap((panel, panelIndex) =>
    panel.keys.flatMap((key) => {
      const info = model.infos.get(key);
      return info == null
        ? []
        : [
            {
              key,
              distribution: model.distributionOf(key),
              info,
              panelId: panel.id,
              panelIndex,
              styleIndex: model.styleOf.get(key) ?? 0,
            },
          ];
    })
  );
