// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RegisteredComponent } from '../../../cellComponents/plugins/types';
import TransitLensCell from './TransitLensCell.vue';
import TransitTextCell from './TransitTextCell.vue';
import TransitValueCell from './TransitValueCell.vue';
import { transitCell } from './names';

export const transitCells: readonly RegisteredComponent[] = [
  [transitCell.TransitLensCell, TransitLensCell, { supportsTableView: false }],
  [transitCell.TransitTextCell, TransitTextCell, { supportsTableView: false }],
  [
    transitCell.TransitValueCell,
    TransitValueCell,
    { supportsTableView: false },
  ],
];
