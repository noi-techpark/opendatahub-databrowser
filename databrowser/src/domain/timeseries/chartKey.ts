// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { parseSeriesKey, SeriesRef, seriesKey } from './seriesKey';

/**
 * A series on the charts, named with the distribution that holds it:
 * `<distribution>@<series key>`. A link made before series carried their
 * distribution names the series key alone; the page then finds its
 * distribution (findSeriesDistribution).
 */
export interface ChartEntry {
  distribution?: string;
  ref: SeriesRef;
}

const AT = '@';

export const chartKey = (distribution: string, ref: SeriesRef): string =>
  `${encodeURIComponent(distribution)}${AT}${seriesKey(ref)}`;

export const parseChartKey = (text: string): ChartEntry | undefined => {
  const at = text.indexOf(AT);
  if (at < 0) {
    const ref = parseSeriesKey(text);
    return ref == null ? undefined : { ref };
  }
  const ref = parseSeriesKey(text.slice(at + 1));
  let distribution: string;
  try {
    distribution = decodeURIComponent(text.slice(0, at));
  } catch {
    return undefined;
  }
  return ref == null || distribution === '' ? undefined : { distribution, ref };
};

/** The key a parsed entry is written back as. */
export const entryKey = ({ distribution, ref }: ChartEntry): string =>
  distribution == null ? seriesKey(ref) : chartKey(distribution, ref);
