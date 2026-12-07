// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { ChartEntry, entryKey, parseChartKey } from './chartKey';
import { encodeSegment } from './seriesKey';

// The chart keys of one chart written compactly, for an address that stays
// short with hundreds of series: keys next to each other that differ only in
// their station share one run,
//   <dataset>@<station type>~<code>!<code>!…~<data type>~<period>[~<leaf>]
// A run of one station is the chart key itself. A code never holds '!', as
// it is escaped here, and a run never holds ',' or ':'
const CODES = '!';

const encodeCode = (scode: string) => encodeSegment(scode).replace(/!/g, '%21');

// What the keys of one run share
const runOf = ({ catalogDataset, ref }: ChartEntry) =>
  [
    catalogDataset == null ? '' : `${encodeURIComponent(catalogDataset)}@`,
    encodeSegment(ref.stype),
    encodeSegment(ref.tname),
    ref.mperiod,
    ref.leaf == null ? '' : encodeSegment(ref.leaf),
  ].join('|');

const writeRun = ({ catalogDataset, ref }: ChartEntry, codes: string[]) => {
  const parts = [
    encodeSegment(ref.stype),
    codes.join(CODES),
    encodeSegment(ref.tname),
    String(ref.mperiod),
  ];
  if (ref.leaf) parts.push(encodeSegment(ref.leaf));
  const series = parts.join('~');
  return catalogDataset == null
    ? series
    : `${encodeURIComponent(catalogDataset)}@${series}`;
};

/** The chart keys of one chart as runs, in their order. */
export const encodeKeyRuns = (keys: readonly string[]): string[] => {
  const runs: string[] = [];
  let open: { entry: ChartEntry; id: string; codes: string[] } | undefined;
  const close = () => {
    if (open != null) runs.push(writeRun(open.entry, open.codes));
  };
  for (const key of keys) {
    const entry = parseChartKey(key);
    if (entry == null) continue;
    const id = runOf(entry);
    if (open?.id === id) {
      open.codes.push(encodeCode(entry.ref.scode));
      continue;
    }
    close();
    open = { entry, id, codes: [encodeCode(entry.ref.scode)] };
  }
  close();
  return runs;
};

const decodeCode = (code: string): string | undefined => {
  try {
    return decodeURIComponent(code);
  } catch {
    return undefined;
  }
};

/**
 * The chart keys of one run, in their order; none when it cannot be read.
 * Each key is read as a chart key, so a run holds what a key may hold.
 */
export const decodeKeyRun = (run: string): string[] => {
  const at = run.indexOf('@');
  const head = at < 0 ? '' : run.slice(0, at + 1);
  const parts = run.slice(at + 1).split('~');
  if (parts.length < 4) return [];
  const [stype, codes, ...rest] = parts;
  return codes!.split(CODES).flatMap((code) => {
    const scode = decodeCode(code);
    if (scode == null || scode === '') return [];
    const entry = parseChartKey(
      `${head}${[stype, encodeSegment(scode), ...rest].join('~')}`
    );
    return entry == null ? [] : [entryKey(entry)];
  });
};
