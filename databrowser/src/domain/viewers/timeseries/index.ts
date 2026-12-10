// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineViewer } from '../defineViewer';

const tableView = () =>
  import('../../datasets/ui/tableView/TableView.vue').then((m) => m.default);

const detailView = () =>
  import('../../datasets/ui/detailView/DetailView.vue').then((m) => m.default);

/** The inventory of a station type: a record is a station. */
export const timeseriesStationsViewer = defineViewer({
  id: 'timeseries-stations',
  family: 'timeseries',
  body: { list: tableView, record: detailView },
  props: {},
  ownsRecordNavigation: false,
  capabilities: {
    export: true,
    edit: false,
    languages: false,
    search: true,
    filters: true,
    columns: true,
    pin: true,
    charts: 'stations',
    feed: false,
  },
  recordCapabilities: { pin: false },
});

/**
 * The measurements of a station type: a record is a series, its id a series
 * key, and the series page brings its own Chart/JSON sub-bar.
 */
export const timeseriesSeriesViewer = defineViewer({
  id: 'timeseries-series',
  family: 'timeseries',
  body: {
    list: () => import('./series/SeriesList.vue').then((m) => m.default),
    record: () => import('./series/SeriesRecord.vue').then((m) => m.default),
  },
  props: {},
  ownsRecordNavigation: true,
  capabilities: {
    export: true,
    edit: false,
    languages: false,
    search: false,
    filters: true,
    columns: false,
    pin: true,
    charts: 'series',
    feed: false,
  },
  recordCapabilities: { filters: false, pin: false },
});
