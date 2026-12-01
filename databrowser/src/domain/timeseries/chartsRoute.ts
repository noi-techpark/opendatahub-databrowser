// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RouteLocationRaw } from 'vue-router';
import { encodeChartsState } from './chartsUrlState';
import { PlacedSeries, placeSeries } from './placement';

export const ChartsPageName = 'ChartsPage';

// The charts page with these series, one chart per unit
export const chartsLocation = (
  series: readonly PlacedSeries[]
): RouteLocationRaw => ({
  name: ChartsPageName,
  query: encodeChartsState({
    panels: placeSeries([], series, () => undefined),
  }),
});
