// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { isAddressableKey } from './valueKinds';

// A series is one data type of one station at one period; a leaf is one inner
// timeseries of a JSON series, addressed by its dotted path
export interface SeriesRef {
  stype: string;
  scode: string;
  tname: string;
  mperiod: number;
  leaf?: string;
}

const SEPARATOR = '~';

// encodeURIComponent leaves '~' alone, but it separates the key segments
export const encodeSegment = (segment: string): string =>
  encodeURIComponent(segment).replace(/~/g, '%7E');

const decodeSegment = (segment: string): string | undefined => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return undefined;
  }
};

// Every free text segment is encoded, so a key never contains '~', ',' or
// whitespace besides the separators and survives panel lists and URLs
export const seriesKey = (ref: SeriesRef): string => {
  const parts = [
    encodeSegment(ref.stype),
    encodeSegment(ref.scode),
    encodeSegment(ref.tname),
    String(ref.mperiod),
  ];
  if (ref.leaf) {
    parts.push(encodeSegment(ref.leaf));
  }
  return parts.join(SEPARATOR);
};

export const parseSeriesKey = (key: string): SeriesRef | undefined => {
  const parts = key.split(SEPARATOR);
  if (parts.length < 4 || parts.length > 5) {
    return undefined;
  }
  const [stype, scode, tname, period, leaf] = parts.map((part, i) =>
    i === 3 ? part : decodeSegment(part)
  );
  const mperiod = Number(period);
  if (
    !stype ||
    !scode ||
    !tname ||
    !/^\d+$/.test(period ?? '') ||
    !Number.isSafeInteger(mperiod) ||
    mperiod <= 0 ||
    (parts.length === 5 && (!leaf || !leaf.split('.').every(isAddressableKey)))
  ) {
    return undefined;
  }
  return leaf
    ? { stype, scode, tname, mperiod, leaf }
    : { stype, scode, tname, mperiod };
};

// The series a leaf belongs to, or the series itself
export const baseRef = (ref: SeriesRef): SeriesRef => ({
  stype: ref.stype,
  scode: ref.scode,
  tname: ref.tname,
  mperiod: ref.mperiod,
});

export const sameSeries = (a: SeriesRef, b: SeriesRef): boolean =>
  seriesKey(a) === seriesKey(b);
