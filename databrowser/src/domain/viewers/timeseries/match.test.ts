// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import snapshot from '../../datasets/config/registry/__fixtures__/catalog-datasets.json';
import { CatalogNature } from '../../catalog/types';
import { resolveViewer } from '../registry';

const catalogDatasets = snapshot.items
  .filter(({ standard }) => standard.name === 'opendatahub-timeseries')
  .map((catalogDataset) => ({
    ...catalogDataset,
    nature: catalogDataset.nature as CatalogNature,
  }));

const ofNature = (nature: CatalogNature) =>
  catalogDatasets.filter((catalogDataset) => catalogDataset.nature === nature);

describe('the timeseries viewers', () => {
  it('have stations and series in the snapshot', () => {
    expect(ofNature('static').length).toBeGreaterThan(0);
    expect(ofNature('realtime').length).toBeGreaterThan(0);
  });

  it.each(ofNature('static'))('open $id as stations', (catalogDataset) => {
    expect(resolveViewer(catalogDataset)).toMatchObject({
      kind: 'viewer',
      viewer: { id: 'timeseries-stations' },
    });
  });

  it.each(ofNature('realtime'))('open $id as series', (catalogDataset) => {
    expect(resolveViewer(catalogDataset)).toMatchObject({
      kind: 'viewer',
      viewer: { id: 'timeseries-series' },
    });
  });
});
