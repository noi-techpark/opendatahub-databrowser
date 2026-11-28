// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RegisteredComponent } from '../../../cellComponents/plugins/types';
import SeriesDataTypeCell from './SeriesDataTypeCell.vue';
import SeriesStationCell from './SeriesStationCell.vue';
import SeriesTableCell from './SeriesTableCell.vue';
import SeriesValueCell from './SeriesValueCell.vue';
import TimeseriesSparklineCell from './TimeseriesSparklineCell.vue';
import { timeseriesCell } from './names';

export const timeseriesCells: readonly RegisteredComponent[] = [
  [
    timeseriesCell.SeriesDataTypeCell,
    SeriesDataTypeCell,
    { supportsTableView: false },
  ],
  [
    timeseriesCell.SeriesStationCell,
    SeriesStationCell,
    { supportsTableView: false },
  ],
  [
    timeseriesCell.SeriesTableCell,
    SeriesTableCell,
    { supportsTableView: false },
  ],
  [
    timeseriesCell.SeriesValueCell,
    SeriesValueCell,
    { supportsTableView: false },
  ],
  [
    timeseriesCell.TimeseriesSparklineCell,
    TimeseriesSparklineCell,
    { supportsTableView: true },
  ],
];
