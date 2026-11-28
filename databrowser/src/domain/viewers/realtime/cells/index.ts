// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RegisteredComponent } from '../../../cellComponents/plugins/types';
import RealtimeDelayCell from './RealtimeDelayCell.vue';
import RealtimePeriodCell from './RealtimePeriodCell.vue';
import RealtimeRefsCell from './RealtimeRefsCell.vue';
import { realtimeCell } from './names';

export const realtimeCells: readonly RegisteredComponent[] = [
  [
    realtimeCell.RealtimeDelayCell,
    RealtimeDelayCell,
    { supportsTableView: false },
  ],
  [
    realtimeCell.RealtimePeriodCell,
    RealtimePeriodCell,
    { supportsTableView: false },
  ],
  [
    realtimeCell.RealtimeRefsCell,
    RealtimeRefsCell,
    { supportsTableView: false },
  ],
];
