// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Viewer } from '../types';

export const contentViewer: Viewer = {
  id: 'content',
  family: 'content',
  match: { standard: 'opendatahub-content' },
  body: {
    list: () =>
      import('../../datasets/ui/tableView/TableView.vue').then(
        (m) => m.default
      ),
    record: () =>
      import('../../datasets/ui/detailView/DetailView.vue').then(
        (m) => m.default
      ),
  },
  capabilities: {
    export: true,
    edit: true,
    languages: true,
    search: true,
    filters: true,
    columns: true,
    charts: false,
  },
};
