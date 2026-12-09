// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { ChartPanel, nextPanelId } from './chartsUrlState';

// A series sent to the charts: `key` is its chart key, the series key with
// the dataset that holds it
export interface PlacedSeries {
  key: string;
  catalogDataset: string;
  kind: 'number' | 'string';
  // An empty unit is a unit of its own, as for a leaf of a JSON series
  unit: string;
}

// The unit a key already on a chart is drawn with; undefined for text and
// for a series whose unit is not known yet
export type UnitOf = (key: string) => string | undefined;

// Where added series go: by the rules, into one chart, or into a new one
export type PlacementTarget = 'auto' | 'new' | { panel: string };

const autoPanel = (
  panels: ChartPanel[],
  series: PlacedSeries,
  unitOf: UnitOf
): ChartPanel | undefined => {
  if (series.kind === 'number') {
    const sameUnit = panels.find((p) =>
      p.keys.some((key) => unitOf(key) === series.unit)
    );
    if (sameUnit != null) return sameUnit;
  } else {
    const last = panels.at(-1);
    if (last != null && last.keys.length > 0) return last;
  }
  return panels.find((p) => p.keys.length === 0);
};

/**
 * Adds series to the charts, as many as asked. A number joins the chart that
 * already shows its unit, text joins the last chart as a state band, and
 * otherwise a series fills the first empty chart or opens a new one; with
 * 'new' all go into one new chart. Numbers are placed first, so text added
 * with them is a band of their chart. A key already shown stays where it is.
 */
export const placeSeries = (
  panels: readonly ChartPanel[],
  added: readonly PlacedSeries[],
  unitOf: UnitOf,
  target: PlacementTarget = 'auto'
): ChartPanel[] => {
  const next = panels.map((p) => ({ ...p, keys: [...p.keys] }));
  const shown = new Set(next.flatMap((p) => p.keys));
  const units = new Map<string, string>();
  const unitOfAny: UnitOf = (key) => units.get(key) ?? unitOf(key);
  let opened: ChartPanel | undefined;

  const open = () => {
    const panel = { id: nextPanelId(next), keys: [] };
    next.push(panel);
    return panel;
  };

  const numbersFirst = [
    ...added.filter((series) => series.kind === 'number'),
    ...added.filter((series) => series.kind !== 'number'),
  ];
  for (const series of numbersFirst) {
    if (shown.has(series.key)) continue;
    let panel: ChartPanel | undefined;
    if (target === 'new') {
      panel = opened ??= open();
    } else if (target !== 'auto') {
      panel = next.find((p) => p.id === target.panel);
    }
    panel ??= autoPanel(next, series, unitOfAny) ?? open();
    panel.keys.push(series.key);
    shown.add(series.key);
    if (series.kind === 'number') units.set(series.key, series.unit);
  }
  return next;
};

// A chart whose hidden series are those of `hidden` it holds
const withHidden = (
  panel: ChartPanel,
  hidden: readonly string[] = []
): ChartPanel => {
  const kept = panel.keys.filter((key) => hidden.includes(key));
  const next: ChartPanel = { ...panel, hidden: kept };
  if (kept.length === 0) delete next.hidden;
  return next;
};

// A removed series is no longer hidden either, so it comes back shown
export const removeSeries = (
  panels: readonly ChartPanel[],
  key: string
): ChartPanel[] =>
  panels.map((p) =>
    withHidden({ ...p, keys: p.keys.filter((k) => k !== key) }, p.hidden)
  );

/** Hides in the chart `id` the series of `hidden` it holds, and shows the others. */
export const setHidden = (
  panels: readonly ChartPanel[],
  id: string,
  hidden: readonly string[]
): ChartPanel[] => panels.map((p) => (p.id === id ? withHidden(p, hidden) : p));

const withShowGaps = (panel: ChartPanel, show: boolean): ChartPanel => {
  const next: ChartPanel = { ...panel, showGaps: true };
  if (!show) delete next.showGaps;
  return next;
};

/** Shows the gaps in the data of the chart `id`, or holds its values over them again. */
export const setShowGaps = (
  panels: readonly ChartPanel[],
  id: string,
  show: boolean
): ChartPanel[] => panels.map((p) => (p.id === id ? withShowGaps(p, show) : p));

// Into another chart, or a new one at the end with 'new'
export const moveSeries = (
  panels: readonly ChartPanel[],
  key: string,
  to: string | 'new'
): ChartPanel[] => {
  if (to !== 'new' && !panels.some((p) => p.id === to)) return [...panels];
  const next = removeSeries(panels, key);
  if (to === 'new') {
    return [...next, { id: nextPanelId(next), keys: [key] }];
  }
  return next.map((p) => (p.id === to ? { ...p, keys: [...p.keys, key] } : p));
};

export const addPanel = (panels: readonly ChartPanel[]): ChartPanel[] => [
  ...panels,
  { id: nextPanelId(panels), keys: [] },
];

export const removePanel = (
  panels: readonly ChartPanel[],
  id: string
): ChartPanel[] => panels.filter((p) => p.id !== id);

// One place up (-1) or down (1); the ends stay
export const shiftPanel = (
  panels: readonly ChartPanel[],
  id: string,
  by: -1 | 1
): ChartPanel[] => {
  const from = panels.findIndex((p) => p.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= panels.length) return [...panels];
  const next = [...panels];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
};
