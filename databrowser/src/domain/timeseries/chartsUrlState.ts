// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { parseSelectionToken, RangeSelection, selectionToken } from './ranges';
import { entryKey, parseChartKey } from './chartKey';
import { baseRef, parseSeriesKey, sameSeries, seriesKey } from './seriesKey';

// The whole charts page lives in the address:
//   v=1&p=a:<key>,<key>&p=b:&t=3d&x=1764158400000
// p: one per chart, `<id>:` then its chart keys in order, each
//    `<distribution>@<series key>` or, in older links, the series key alone
//    (an empty chart is `<id>:`); t: range token; x: cursor in ms. Keys never
//    contain ',' or ':' because every name inside them is percent-encoded
const CHARTS_STATE_VERSION = 1;

export const MAX_SERIES = 16;
export const MAX_PER_PANEL = 8;

export interface ChartPanel {
  id: string;
  keys: string[];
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

export const encodeChartsState = (
  state: ChartsState
): Record<string, string | string[]> => {
  const out: Record<string, string | string[]> = {
    v: String(CHARTS_STATE_VERSION),
    p: state.panels.map((p) => `${p.id}:${p.keys.join(',')}`),
  };
  const token = state.range == null ? null : selectionToken(state.range);
  if (token != null) out.t = token;
  if (state.cursor != null && isCursor(Math.round(state.cursor))) {
    out.x = String(Math.round(state.cursor));
  }
  return out;
};

const parsePanels = (lines: string[]): ChartPanel[] => {
  const panels: ChartPanel[] = [];
  const seen = new Set<string>();
  let count = 0;
  for (const line of lines) {
    if (panels.length >= MAX_SERIES) break;
    const colon = line.indexOf(':');
    const rawId = colon > 0 ? line.slice(0, colon) : '';
    const list = colon >= 0 ? line.slice(colon + 1) : line;
    if (colon === 0 || (colon > 0 && !PANEL_ID.test(rawId))) continue;
    const keys: string[] = [];
    for (const text of list.split(',')) {
      const entry = parseChartKey(text);
      if (entry == null) continue;
      const key = entryKey(entry);
      if (
        seen.has(key) ||
        count >= MAX_SERIES ||
        keys.length >= MAX_PER_PANEL
      ) {
        continue;
      }
      seen.add(key);
      keys.push(key);
      count += 1;
    }
    if (colon < 0 && keys.length === 0) continue;
    const id =
      rawId !== '' && !panels.some((p) => p.id === rawId)
        ? rawId
        : nextPanelId(panels);
    panels.push({ id, keys });
  }
  return panels;
};

// Unreadable parts are dropped, never thrown: a hand-edited link still opens.
// A version this code does not know opens as an empty page
export const decodeChartsState = (params: UrlParams): ChartsState => {
  const version = valuesOf(params, 'v')[0];
  if (version != null && version !== String(CHARTS_STATE_VERSION)) {
    return { panels: [] };
  }
  const state: ChartsState = { panels: parsePanels(valuesOf(params, 'p')) };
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

// Keeps leaf keys only, once each and at most MAX_SERIES; with `of` only the
// leaves of that series, and none when `of` is not a series key
export const decodeLeaves = (
  value: string | null | undefined,
  of?: string
): string[] => {
  const base = of == null ? undefined : parseSeriesKey(of);
  if (of != null && base == null) return [];
  const keys = new Set<string>();
  for (const text of (value ?? '').split(',')) {
    if (keys.size >= MAX_SERIES) break;
    const ref = parseSeriesKey(text);
    if (ref?.leaf == null) continue;
    if (base != null && !sameSeries(baseRef(ref), baseRef(base))) continue;
    keys.add(seriesKey(ref));
  }
  return [...keys];
};
