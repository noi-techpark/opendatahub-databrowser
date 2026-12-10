// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineViewer } from '../defineViewer';

export const contentViewer = defineViewer({
  id: 'content',
  family: 'content',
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
  props: {},
  ownsRecordNavigation: false,
  capabilities: {
    export: true,
    edit: true,
    languages: true,
    search: true,
    filters: true,
    columns: true,
    pin: true,
    charts: 'none',
    feed: false,
  },
  recordCapabilities: { pin: false },
});
