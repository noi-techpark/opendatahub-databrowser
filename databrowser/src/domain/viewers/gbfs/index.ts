// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Viewer } from '../types';

// Every nature: the catalog registers GBFS as static, though its status
// feeds change by the minute
export const gbfsViewer: Viewer = {
  id: 'gbfs',
  match: { standard: 'gbfs' },
  body: { list: () => import('./GbfsBody.vue').then((m) => m.default) },
  capabilities: {
    export: false,
    edit: false,
    languages: false,
    search: false,
    filters: true,
    columns: false,
    charts: false,
  },
};
