// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { parseSelectionToken, RangeSelection, selectionToken } from './ranges';
import { entryKey, parseChartKey } from './chartKey';
import { decodeKeyRun, encodeKeyRuns } from './chartKeyRuns';
import { baseRef, parseSeriesKey, sameSeries, seriesKey } from './seriesKey';

// The whole charts page lives in the address:
//   v=2&p=a:<run>,<run>&p=b:&t=3d&x=1764158400000
// p: one per chart, `<id>:` then its series in order as runs of chart keys
//    that differ only in their station (chartKeyRuns), so a chart of a
//    hundred stations of one data type costs a few characters each (an
//    empty chart is `<id>:`), then options each after a `;`: the indexes of
//    the series hidden in its legend when some are (`a:<run>;0.4`) and `g`
//    when the chart shows the gaps in its data (`a:<run>;0.4;g`); t: range token; x: cursor
//    in ms. Version 1, which listed every chart key
//    `<dataset>@<series key>` or, in older links, the series key alone,
//    still opens. Runs and keys never contain ',', ':' or ';' because every
//    name inside them is percent-encoded
const CHARTS_STATE_VERSION = 2;
const LIST_VERSION = 1;

export interface ChartPanel {
  id: string;
  keys: string[];
  // Keys of the series hidden in the chart's legend; none when unset
  hidden?: string[];
  // The chart leaves its lines open where data is missing, instead of
  // holding each value until the next one
  showGaps?: true;
}

export interface ChartsState {
  panels: ChartPanel[];
  range?: RangeSelection;
  // Time under the shared cursor, ms
  cursor?: number;
}

// The shape of a router query, or of URLSearchParams read into an object
export type UrlParams = Record<
  string,
  string | null | undefined | (string | null | undefined)[]
>;

const PANEL_ID = /^[A-Za-z0-9_-]{1,16}$/;
const OPTION = ';';
const HIDDEN_INDEXES = /^\d+(\.\d+)*$/;
const SHOW_GAPS = 'g';
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// Largest time a Date can hold
const MAX_CURSOR_MS = 8.64e15;

const isCursor = (ms: number) =>
  Number.isSafeInteger(ms) && Math.abs(ms) <= MAX_CURSOR_MS;

export const nextPanelId = (panels: readonly ChartPanel[]): string => {
  const taken = new Set(panels.map((p) => p.id));
  const letter = [...LETTERS].find((c) => !taken.has(c));
  if (letter != null) return letter;
  let n = panels.length + 1;
  while (taken.has(`p${n}`)) n += 1;
  return `p${n}`;
};

const valuesOf = (params: UrlParams, name: string): string[] => {
  const raw = params[name];
  return (Array.isArray(raw) ? raw : [raw]).filter(
    (value): value is string => typeof value === 'string'
  );
};

// Only keys the chart holds count, so a removed series leaves no index
const encodeOptions = ({ keys, hidden = [], showGaps }: ChartPanel): string => {
  const indexes = keys.flatMap((key, i) => (hidden.includes(key) ? [i] : []));
  const options = [
    ...(indexes.length > 0 ? [indexes.join('.')] : []),
    ...(showGaps ? [SHOW_GAPS] : []),
  ];
  return options.map((option) => `${OPTION}${option}`).join('');
};

const decodeHidden = (text: string, keys: readonly string[]): string[] => {
  const indexes = new Set(text.split('.').map(Number));
  return keys.filter((_, i) => indexes.has(i));
};

// An option this code does not know is dropped
const decodeOptions = (
  options: readonly string[],
  keys: readonly string[]
): Pick<ChartPanel, 'hidden' | 'showGaps'> => {
  const indexes = options.find((option) => HIDDEN_INDEXES.test(option));
  const hidden = indexes == null ? [] : decodeHidden(indexes, keys);
  return {
    ...(hidden.length > 0 ? { hidden } : {}),
    ...(options.includes(SHOW_GAPS) ? { showGaps: true as const } : {}),
  };
};

// The keys the charts state writes; every other key is not the charts'
const CHARTS_STATE_KEYS = ['v', 'p', 't', 'x'];
export const ownsChartsStateKey = (key: string): boolean =>
  CHARTS_STATE_KEYS.includes(key);

export const encodeChartsState = (
  state: ChartsState
): Record<string, string | string[]> => {
  const out: Record<string, string | string[]> = {
    v: String(CHARTS_STATE_VERSION),
    p: state.panels.map(
      (p) => `${p.id}:${encodeKeyRuns(p.keys).join(',')}${encodeOptions(p)}`
    ),
  };
  const token = state.range == null ? null : selectionToken(state.range);
  if (token != null) out.t = token;
  if (state.cursor != null && isCursor(Math.round(state.cursor))) {
    out.x = String(Math.round(state.cursor));
  }
  return out;
};

// A key of a version 1 link, as it is written back
const listedKey = (text: string): string[] => {
  const entry = parseChartKey(text);
  return entry == null ? [] : [entryKey(entry)];
};

const parsePanels = (
  lines: string[],
  keysOf: (item: string) => string[]
): ChartPanel[] => {
  const panels: ChartPanel[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const colon = line.indexOf(':');
    const rawId = colon > 0 ? line.slice(0, colon) : '';
    const body = colon >= 0 ? line.slice(colon + 1) : line;
    const [list = '', ...options] = body.split(OPTION);
    if (colon === 0 || (colon > 0 && !PANEL_ID.test(rawId))) continue;
    const keys: string[] = [];
    for (const key of list.split(',').flatMap(keysOf)) {
      if (seen.has(key)) continue;
      seen.add(key);
      keys.push(key);
    }
    if (colon < 0 && keys.length === 0) continue;
    const id =
      rawId !== '' && !panels.some((p) => p.id === rawId)
        ? rawId
        : nextPanelId(panels);
    panels.push({ id, keys, ...decodeOptions(options, keys) });
  }
  return panels;
};

// Unreadable parts are dropped, never thrown: a hand-edited link still opens.
// A version this code does not know opens as an empty page
export const decodeChartsState = (params: UrlParams): ChartsState => {
  const version = valuesOf(params, 'v')[0] ?? String(LIST_VERSION);
  const keysOf =
    version === String(CHARTS_STATE_VERSION)
      ? decodeKeyRun
      : version === String(LIST_VERSION)
        ? listedKey
        : undefined;
  if (keysOf == null) return { panels: [] };
  const state: ChartsState = {
    panels: parsePanels(valuesOf(params, 'p'), keysOf),
  };
  const range = parseSelectionToken(valuesOf(params, 't')[0]);
  if (range != null) state.range = range;
  const cursor = valuesOf(params, 'x')[0];
  if (cursor != null && /^-?\d+$/.test(cursor) && isCursor(Number(cursor))) {
    state.cursor = Number(cursor);
  }
  return state;
};

// Selected leaves of a JSON series page: `lv=<key>,<key>`, each a full series key
export const encodeLeaves = (keys: readonly string[]): string | undefined =>
  keys.length > 0 ? keys.join(',') : undefined;

// Keeps leaf keys only, once each; with `of` only the leaves of that series,
// and none when `of` is not a series key
export const decodeLeaves = (
  value: string | null | undefined,
  of?: string
): string[] => {
  const base = of == null ? undefined : parseSeriesKey(of);
  if (of != null && base == null) return [];
  const keys = new Set<string>();
  for (const text of (value ?? '').split(',')) {
    const ref = parseSeriesKey(text);
    if (ref?.leaf == null) continue;
    if (base != null && !sameSeries(baseRef(ref), baseRef(base))) continue;
    keys.add(seriesKey(ref));
  }
  return [...keys];
};
