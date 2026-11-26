// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RouteLocationRaw } from 'vue-router';
import { encodeChartsState, MAX_SERIES, UrlParams } from './chartsUrlState';
import { PlacedSeries, placeSeries } from './placement';

export const ChartsPageName = 'ChartsPage';

// How many series were sent to the charts when more than they hold:
// `of=<count>`, so the page can say it shows the first MAX_SERIES of them
export const SENT_KEY = 'of';

export const decodeSent = (params: UrlParams): number | undefined => {
  const raw = params[SENT_KEY];
  const count = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isSafeInteger(count) && count > MAX_SERIES ? count : undefined;
};

export const sentQuery = (count: number): Record<string, string> =>
  count > MAX_SERIES ? { [SENT_KEY]: String(count) } : {};

// The charts page with these series on charts of their own, the first
// MAX_SERIES of them
export const chartsLocation = (
  series: readonly PlacedSeries[]
): RouteLocationRaw => ({
  name: ChartsPageName,
  query: {
    ...encodeChartsState({
      panels: placeSeries([], series, () => undefined),
    }),
    ...sentQuery(series.length),
  },
});
