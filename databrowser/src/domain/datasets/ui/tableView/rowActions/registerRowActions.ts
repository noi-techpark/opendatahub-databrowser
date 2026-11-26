// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  goToTimeseries,
  showStationInCharts,
} from '../../../../viewers/timeseries/rowActions';
import { RowAction } from '../types';

// The actions a list view config can name in `rowActions`
export const registeredRowActions: Readonly<Record<string, RowAction>> = {
  'timeseries.showInCharts': showStationInCharts,
  'timeseries.goToTimeseries': goToTimeseries,
};

// The actions of the names that are registered, in their order
export const rowActionsOf = (names: readonly string[] = []): RowAction[] =>
  names.flatMap((name) => registeredRowActions[name] ?? []);
