// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineViewer } from '../defineViewer';

// Read from the feed in the browser and polled, whatever nature the catalog
// gives it (see its row in registry.ts)
export const gbfsViewer = defineViewer({
  id: 'gbfs',
  body: { list: () => import('./GbfsBody.vue').then((m) => m.default) },
  props: {},
  ownsRecordNavigation: false,
  capabilities: {
    export: false,
    edit: false,
    languages: false,
    search: false,
    filters: true,
    columns: false,
    pin: true,
    charts: 'none',
    feed: true,
  },
  recordCapabilities: { pin: false },
});
