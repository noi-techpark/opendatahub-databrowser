// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { LegendText } from './labels';
import type { SeriesStyle } from './seriesStyle';

export interface LegendEntry {
  key: string;
  kind: 'number' | 'string';
  style: SeriesStyle;
  text: LegendText;
}

// A row of the hidden table, every cell formatted
export interface SummaryRow {
  key: string;
  label: string;
  count: string;
  range: string;
  latest: string;
}
