// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Plugin } from 'vue';
import { registerCells } from '../cellComponents/plugins/cellRegistry';
import type { RegisteredComponent } from '../cellComponents/plugins/types';
import { registerRowActions } from '../datasets/ui/tableView/rowActions/registerRowActions';
import type { RowAction } from '../datasets/ui/tableView/types';
import { gbfsCells } from './gbfs/cells';
import { realtimeCells } from './realtime/cells';
import { timeseriesCells } from './timeseries/cells';
import { timeseriesRowActions } from './timeseries/rowActions';
import { transitCells } from './transit/cells';

// The cells and row actions the viewer folders declare. Kept apart from the
// registry because the cells import the stores that read the registry
export const viewerCells: readonly RegisteredComponent[] = [
  ...realtimeCells,
  ...gbfsCells,
  ...timeseriesCells,
  ...transitCells,
];

export const viewerRowActions: Readonly<Record<string, RowAction>> = {
  ...timeseriesRowActions,
};

/** Registers the viewers' cells and row actions; installed at wiring time. */
export const viewerExtensions: Plugin = {
  install(app) {
    app.use(registerCells(viewerCells));
    app.use(registerRowActions(viewerRowActions));
  },
};
