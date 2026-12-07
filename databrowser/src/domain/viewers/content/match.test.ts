// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import snapshot from '../../datasets/config/registry/__fixtures__/catalog-datasets.json';
import { CatalogNature } from '../../catalog/types';
import { resolveViewer } from '../registry';

const catalogDatasets = snapshot.items.filter(
  ({ standard }) => standard.name === 'opendatahub-content'
);

describe('the content viewer', () => {
  it.each(catalogDatasets)('opens $id', (catalogDataset) => {
    expect(
      resolveViewer({
        ...catalogDataset,
        nature: catalogDataset.nature as CatalogNature,
      })
    ).toMatchObject({ kind: 'viewer', viewer: { id: 'content' } });
  });
});
