// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineViewer } from '../defineViewer';

/**
 * A static archive, GTFS or NeTEx, browsed as an entity graph served by the
 * public-transport-querify service (ADR 0041): nothing to export or edit, no columns to
 * choose; search and filters are the body's own. A record is an entity of the
 * graph, `<type>:<key>`, with its own sub-bar.
 */
export const transitViewer = defineViewer({
  id: 'transit',
  body: {
    list: () => import('./TransitList.vue').then((m) => m.default),
    record: () => import('./TransitRecord.vue').then((m) => m.default),
  },
  props: {},
  ownsRecordNavigation: true,
  capabilities: {
    export: false,
    edit: false,
    languages: false,
    search: true,
    filters: true,
    columns: false,
    pin: true,
    charts: 'none',
    feed: false,
  },
  recordCapabilities: { pin: false },
});
