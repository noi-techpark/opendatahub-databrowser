// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Viewer } from '../types';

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
  },
};

export const timeseriesSeriesViewer: Viewer = {
  id: 'timeseries-series',
  family: 'timeseries',
  match: { standard: 'opendatahub-timeseries', natures: ['realtime'] },
  body: { list: tableView, record: detailView },
  // The station table renders the series until the series list replaces it,
  // with the search box and the column choice it has today
  capabilities: {
    export: true,
    edit: false,
    languages: false,
    search: true,
    filters: true,
    columns: true,
  },
};
