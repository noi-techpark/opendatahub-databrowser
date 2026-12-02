// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ChartGaps } from 'opendatahub-vue-design';

// Many sensors send a value only when it changes, so a pause is mostly the
// last value going on: a chart holds it until the next one. Showing the gaps
// leaves the line open where values are missing for longer than the period
export const chartGaps = (showGaps: boolean): ChartGaps =>
  showGaps ? 'break' : 'hold';
