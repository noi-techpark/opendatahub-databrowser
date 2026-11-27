// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Capabilities, Viewer } from '../types';

// Read from the feed in the browser: nothing to export through an API, no
// columns to choose. Filters are the body's own
const capabilities: Capabilities = {
  export: false,
  edit: false,
  languages: false,
  search: false,
  filters: true,
  columns: false,
  charts: false,
};

const entities = ['vehicles', 'trips', 'alerts'] as const;

// A record is a trip or an alert of the feed: its page brings its own bar
const ownsRecordNavigation = () => true;

export const gtfsRtViewer: Viewer = {
  id: 'gtfs-rt',
  match: {
    standard: 'gtfs-rt',
    natures: ['realtime'],
    mediaTypes: ['application/json', 'application/x-protobuf'],
    entities,
  },
  body: {
    list: () => import('./GtfsRtList.vue').then((m) => m.default),
    record: () => import('./GtfsRtRecord.vue').then((m) => m.default),
  },
  ownsRecordNavigation,
  capabilities,
};

export const siriViewer: Viewer = {
  id: 'siri',
  match: {
    standard: 'siri',
    natures: ['realtime'],
    mediaTypes: ['application/xml', 'text/xml', 'application/json'],
    entities,
  },
  body: {
    list: () => import('./SiriList.vue').then((m) => m.default),
    record: () => import('./SiriRecord.vue').then((m) => m.default),
  },
  ownsRecordNavigation,
  capabilities,
};
