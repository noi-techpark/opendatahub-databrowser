// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import snapshot from '../../datasets/config/registry/__fixtures__/catalog-distributions.json';
import { CatalogNature } from '../../catalog/types';
import { resolveViewer } from '../registry';

const distributions = snapshot.items.filter(
  ({ standard }) => standard.name === 'opendatahub-content'
);

describe('the content viewer', () => {
  it.each(distributions)('opens $id', (distribution) => {
    expect(
      resolveViewer({
        ...distribution,
        nature: distribution.nature as CatalogNature,
      })
    ).toMatchObject({ kind: 'viewer', viewer: { id: 'content' } });
  });
});
