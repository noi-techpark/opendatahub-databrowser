// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RegisteredComponent } from '../../../cellComponents/plugins/types';
import GbfsAvailabilityCell from './GbfsAvailabilityCell.vue';
import GbfsStateCell from './GbfsStateCell.vue';
import { gbfsCell } from './names';

export const gbfsCells: readonly RegisteredComponent[] = [
  [
    gbfsCell.GbfsAvailabilityCell,
    GbfsAvailabilityCell,
    { supportsTableView: false },
  ],
  [gbfsCell.GbfsStateCell, GbfsStateCell, { supportsTableView: false }],
];
