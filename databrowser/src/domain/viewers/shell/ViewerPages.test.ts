// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount } from '@vue/test-utils';
import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogNature } from '../../catalog/types';
import { resolveViewer } from '../registry';
import { Viewer } from '../types';
import ViewerListPage from './ViewerListPage.vue';
import ViewerRecordPage from './ViewerRecordPage.vue';

const state = vi.hoisted(() => ({ viewer: undefined as Viewer | undefined }));

vi.mock('../../catalog/catalogContextStore', () => ({
  useCatalogContextStore: () => ({ viewer: ref(state.viewer) }),
}));

vi.mock('../../../pages/datasets/DatasetBaseLayout.vue', () => ({
  default: { template: '<div><slot /></div>' },
}));
vi.mock('../../../pages/datasets/SingleDatasetLayout.vue', () => ({
  default: { template: '<div><slot /></div>' },
}));
vi.mock('../../datasets/ui/tableView/TableView.vue', () => ({
  default: { template: '<div data-test="table-view" />' },
}));
vi.mock('../../datasets/ui/detailView/DetailView.vue', () => ({
  default: { template: '<div data-test="detail-view" />' },
}));

vi.mock('../timeseries/series/SeriesList.vue', () => ({
  default: { template: '<div data-test="series-list" />' },
}));

vi.mock('../timeseries/series/SeriesRecord.vue', () => ({
  default: { template: '<div data-test="series-record" />' },
}));

const viewerOf = (standard: string, nature: CatalogNature) => {
  const resolution = resolveViewer({ standard: { name: standard }, nature });
  if (resolution.kind !== 'viewer') {
    throw new Error(`no viewer for ${standard} ${nature}`);
  }
  return resolution.viewer;
};

const render = async (page: typeof ViewerListPage) => {
  const wrapper = mount(page);
  await flushPromises();
  return wrapper;
};

describe.each([
  ['content', 'opendatahub-content', 'static', 'table-view', 'detail-view'],
  [
    'timeseries-stations',
    'opendatahub-timeseries',
    'static',
    'table-view',
    'detail-view',
  ],
  [
    'timeseries-series',
    'opendatahub-timeseries',
    'realtime',
    'series-list',
    'series-record',
  ],
] as const)('the %s viewer', (id, standard, nature, list, record) => {
  const bodies = [
    'table-view',
    'detail-view',
    'series-list',
    'series-record',
  ] as const;
  const shown = (wrapper: Awaited<ReturnType<typeof render>>) =>
    bodies.filter((body) => wrapper.find(`[data-test="${body}"]`).exists());

  beforeEach(() => {
    state.viewer = viewerOf(standard, nature);
  });

  it('is the viewer of the distribution', () => {
    expect(state.viewer?.id).toBe(id);
  });

  it(`renders the ${list} on the list page`, async () => {
    expect(shown(await render(ViewerListPage))).toEqual([list]);
  });

  it(`renders the ${record} on the record page`, async () => {
    expect(shown(await render(ViewerRecordPage))).toEqual([record]);
  });
});

describe('a page before its viewer is known', () => {
  beforeEach(() => {
    state.viewer = undefined;
  });

  it('renders the layout without a body', async () => {
    const wrapper = await render(ViewerListPage);
    expect(wrapper.html()).toBe('<div></div>');
  });
});
