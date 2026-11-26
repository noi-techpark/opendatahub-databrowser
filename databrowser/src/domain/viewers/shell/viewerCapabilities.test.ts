// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveViewer } from '../registry';
import { Viewer } from '../types';
import { useViewerCapabilities } from './viewerCapabilities';

const state = vi.hoisted(() => ({
  viewer: undefined as Viewer | undefined,
  domain: undefined as string | undefined,
}));

vi.mock('../../catalog/catalogContextStore', () => ({
  useCatalogContextStore: () => ({ viewer: ref(state.viewer) }),
}));

vi.mock('../../datasets/config/store/datasetBaseInfoStore', () => ({
  useDatasetBaseInfoStore: () => ({ datasetDomain: ref(state.domain) }),
}));

const series = resolveViewer({
  standard: { name: 'opendatahub-timeseries' },
  nature: 'realtime',
});

describe('useViewerCapabilities', () => {
  beforeEach(() => {
    state.viewer = undefined;
    state.domain = undefined;
  });

  it('takes the capabilities of the viewer', () => {
    state.viewer = series.kind === 'viewer' ? series.viewer : undefined;
    state.domain = 'mobility';
    expect(useViewerCapabilities().value).toEqual(state.viewer?.capabilities);
  });

  it.each([
    ['tourism', true],
    ['mobility', false],
  ])(
    'gives a %s path route the capabilities of its family',
    (domain, languages) => {
      state.domain = domain;
      expect(useViewerCapabilities().value).toMatchObject({
        languages,
        search: true,
        filters: true,
        columns: true,
        export: true,
      });
    }
  );

  it('offers the table controls until the viewer is known', () => {
    expect(useViewerCapabilities().value).toMatchObject({
      languages: false,
      search: true,
      filters: true,
      columns: true,
      export: true,
    });
  });
});
