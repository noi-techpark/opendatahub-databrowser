// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Capabilities, Viewer } from '../types';

// The graph is served by the transit-graph service: nothing to export or
// edit, no columns to choose; search and filters are the body's own
const capabilities: Capabilities = {
  export: false,
  edit: false,
  languages: false,
  search: true,
  filters: true,
  columns: false,
  charts: false,
};

const body: Viewer['body'] = {
  list: () => import('./TransitList.vue').then((m) => m.default),
  record: () => import('./TransitRecord.vue').then((m) => m.default),
};

// A record is an entity of the graph, `<type>:<key>`, with its own sub-bar
const ownsRecordNavigation = () => true;

// A static archive, GTFS or NeTEx, browsed as an entity graph (ADR 0041)
export const transitViewers: Viewer[] = (['gtfs', 'netex'] as const).map(
  (standard) => ({
    id: `transit-${standard}`,
    match: { standard, natures: ['static'] },
    body,
    ownsRecordNavigation,
    capabilities,
  })
);
