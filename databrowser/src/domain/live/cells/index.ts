// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { registerCells } from '../../cellComponents/plugins/cellRegistry';
import type { RegisteredComponent } from '../../cellComponents/plugins/types';
import LiveAgeCell from './LiveAgeCell.vue';
import LiveNameCell from './LiveNameCell.vue';
import { liveCell } from './names';

export const liveCells: readonly RegisteredComponent[] = [
  [liveCell.LiveAgeCell, LiveAgeCell, { supportsTableView: false }],
  [liveCell.LiveNameCell, LiveNameCell, { supportsTableView: false }],
];

export const liveCellsPlugin = registerCells(liveCells);
