// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { registerViewerLookup } from '../domain/catalog/viewerLookup';
import { viewerLookup } from '../domain/viewers/registry';

// main.ts registers the lookup through appExtensions; tests of the catalog
// read it without mounting an app
registerViewerLookup(viewerLookup);
