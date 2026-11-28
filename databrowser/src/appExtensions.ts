// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Plugin } from 'vue';
import registerCellComponents from './domain/cellComponents/plugins/registerCellComponents';
import { registerViewerLookup } from './domain/catalog/viewerLookup';
import { liveCellsPlugin } from './domain/live/cells';
import { viewerExtensions } from './domain/viewers/extensions';
import { viewerLookup } from './domain/viewers/registry';

/**
 * What modules bring, registered at wiring time: the core cells, then those
 * the live pages and the viewers bring, and the lookup that lets the catalog
 * ask the viewers without importing them.
 */
const appExtensions: Plugin = {
  install(app) {
    registerViewerLookup(viewerLookup);
    app.use(registerCellComponents);
    app.use(liveCellsPlugin);
    app.use(viewerExtensions);
  },
};

export default appExtensions;
