// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Viewer } from '../types';
import { seriesOfRecord } from './seriesRecord';

const tableView = () =>
  import('../../datasets/ui/tableView/TableView.vue').then((m) => m.default);

const detailView = () =>
  import('../../datasets/ui/detailView/DetailView.vue').then((m) => m.default);

export const timeseriesStationsViewer: Viewer = {
  id: 'timeseries-stations',
  family: 'timeseries',
  match: { standard: 'opendatahub-timeseries', natures: ['static'] },
  body: { list: tableView, record: detailView },
  capabilities: {
    export: true,
    edit: false,
    languages: false,
    search: true,
    filters: true,
    columns: true,
    charts: false,
  },
};

// Its family stays: a record that is not a series key is a station, shown by
// the configured station detail
export const timeseriesSeriesViewer: Viewer = {
  id: 'timeseries-series',
  family: 'timeseries',
  match: { standard: 'opendatahub-timeseries', natures: ['realtime'] },
  body: {
    list: () => import('./series/SeriesList.vue').then((m) => m.default),
    record: () => import('./series/SeriesRecord.vue').then((m) => m.default),
  },
  ownsRecordNavigation: (recordId, distribution) =>
    seriesOfRecord(recordId, distribution) != null,
  capabilities: {
    export: true,
    edit: false,
    languages: false,
    search: false,
    filters: true,
    columns: false,
    charts: true,
  },
};
