// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Plugin } from 'vue';
import registerCellComponents from './domain/cellComponents/plugins/registerCellComponents';
import { liveCellsPlugin } from './domain/live/cells';
import { viewerExtensions } from './domain/viewers/extensions';

/**
 * The cells and row actions of every module, registered by name at wiring
 * time: the core cells, then those the live pages and the viewers bring.
 */
const appExtensions: Plugin = {
  install(app) {
    app.use(registerCellComponents);
    app.use(liveCellsPlugin);
    app.use(viewerExtensions);
  },
};

export default appExtensions;
