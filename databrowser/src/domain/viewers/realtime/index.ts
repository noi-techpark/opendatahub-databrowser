// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineViewer } from '../defineViewer';
import type { Capabilities } from '../../catalog/viewerContract';
import type { RealtimeFormatId } from './format';

// Read from the feed in the browser: nothing to export through an API, no
// columns to choose, filters are the body's own
const capabilities: Capabilities = {
  export: false,
  edit: false,
  languages: false,
  search: false,
  filters: true,
  columns: false,
  pin: true,
  charts: 'none',
  feed: true,
};

// A vehicle, a trip or an alert has its page: the list's filters filter nothing
// there, and a record URL cannot be pinned
const recordCapabilities = { filters: false, pin: false };

/** The vehicles of a feed in one format; a vehicle is a record with its own sub-bar. */
export const realtimeVehicles = (format: RealtimeFormatId) =>
  defineViewer({
    id: `realtime-vehicles-${format}`,
    body: {
      list: () => import('./VehiclesBody.vue').then((m) => m.default),
      record: () => import('./VehicleRecordBody.vue').then((m) => m.default),
    },
    props: { format },
    ownsRecordNavigation: true,
    capabilities,
    recordCapabilities,
  });

/** The trips of a feed in one format; a trip is a record with its own sub-bar. */
export const realtimeTrips = (format: RealtimeFormatId) =>
  defineViewer({
    id: `realtime-trips-${format}`,
    body: {
      list: () => import('./TripsBody.vue').then((m) => m.default),
      record: () => import('./TripRecordBody.vue').then((m) => m.default),
    },
    props: { format },
    ownsRecordNavigation: true,
    capabilities,
    recordCapabilities,
  });

/** The alerts of a feed in one format; an alert is a record with its own sub-bar. */
export const realtimeAlerts = (format: RealtimeFormatId) =>
  defineViewer({
    id: `realtime-alerts-${format}`,
    body: {
      list: () => import('./AlertsBody.vue').then((m) => m.default),
      record: () => import('./AlertRecordBody.vue').then((m) => m.default),
    },
    props: { format },
    ownsRecordNavigation: true,
    capabilities,
    recordCapabilities,
  });
