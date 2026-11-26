// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import snapshot from '../../datasets/config/registry/__fixtures__/catalog-distributions.json';
import { CatalogNature } from '../../catalog/types';
import { resolveViewer } from '../registry';

const distributions = snapshot.items
  .filter(({ standard }) => standard.name === 'opendatahub-timeseries')
  .map((distribution) => ({
    ...distribution,
    nature: distribution.nature as CatalogNature,
  }));

const ofNature = (nature: CatalogNature) =>
  distributions.filter((distribution) => distribution.nature === nature);

describe('the timeseries viewers', () => {
  it('have stations and series in the snapshot', () => {
    expect(ofNature('static').length).toBeGreaterThan(0);
    expect(ofNature('realtime').length).toBeGreaterThan(0);
  });

  it.each(ofNature('static'))('open $id as stations', (distribution) => {
    expect(resolveViewer(distribution)).toMatchObject({
      kind: 'viewer',
      viewer: { id: 'timeseries-stations' },
    });
  });

  it.each(ofNature('realtime'))('open $id as series', (distribution) => {
    expect(resolveViewer(distribution)).toMatchObject({
      kind: 'viewer',
      viewer: { id: 'timeseries-series' },
    });
  });
});
