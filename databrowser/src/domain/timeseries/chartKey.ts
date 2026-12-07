// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { parseSeriesKey, SeriesRef, seriesKey } from './seriesKey';

/**
 * A series on the charts, named with the dataset that holds it:
 * `<dataset>@<series key>`. A link made before series carried their
 * dataset names the series key alone; the page then finds its
 * dataset (findSeriesCatalogDataset).
 */
export interface ChartEntry {
  catalogDataset?: string;
  ref: SeriesRef;
}

const AT = '@';

export const chartKey = (catalogDataset: string, ref: SeriesRef): string =>
  `${encodeURIComponent(catalogDataset)}${AT}${seriesKey(ref)}`;

export const parseChartKey = (text: string): ChartEntry | undefined => {
  const at = text.indexOf(AT);
  if (at < 0) {
    const ref = parseSeriesKey(text);
    return ref == null ? undefined : { ref };
  }
  const ref = parseSeriesKey(text.slice(at + 1));
  let catalogDataset: string;
  try {
    catalogDataset = decodeURIComponent(text.slice(0, at));
  } catch {
    return undefined;
  }
  return ref == null || catalogDataset === ''
    ? undefined
    : { catalogDataset, ref };
};

/** The key a parsed entry is written back as. */
export const entryKey = ({ catalogDataset, ref }: ChartEntry): string =>
  catalogDataset == null ? seriesKey(ref) : chartKey(catalogDataset, ref);
