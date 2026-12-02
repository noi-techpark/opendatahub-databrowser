// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const root = __dirname;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(vue|ts)$/.test(path) && !path.endsWith('.test.ts') ? [path] : [];
  });
}

// Links open in the same tab. These files keep a new tab because leaving the
// page would lose an edit in progress or the person's place: pinning to the
// console, links inside the record editor and a download from it.
const allowed = new Set([
  'components/html/TipTapEditor.vue',
  'domain/cellComponents/components/cells/editVideoItemsCell/EditVideoItemsTable.vue',
  'domain/cellComponents/components/utils/editList/download/fileDownload.ts',
  'domain/datasets/ui/editView/EditHint.vue',
  'domain/datasets/ui/header/DatasetHeaderButton.vue',
  'domain/datasets/ui/header/DatasetHeaderPinButton.vue',
  'domain/timeseries/charts/ChartsPanel.vue',
]);

it('opens a new tab only where the allowlist says', () => {
  const offenders = sources(root)
    .map((path) => path.slice(root.length + 1))
    .filter(
      (path) =>
        !allowed.has(path) &&
        /_blank|window\.open\(/.test(readFileSync(join(root, path), 'utf8'))
    );
  expect(offenders).toEqual([]);
});
