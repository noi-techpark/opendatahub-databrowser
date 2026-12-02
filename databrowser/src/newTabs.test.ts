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

// Links open in the same tab. A file here keeps a new tab the user approved.
const allowed = new Set([
  // A link clicked while editing rich text would lose the edit; saved HTML has no target
  'components/html/TipTapEditor.vue',
  // A record's video opens beside the editor, which would lose the edit
  'domain/cellComponents/components/cells/editVideoItemsCell/EditVideoItemsTable.vue',
  // A file downloaded from the editor opens beside it, which would lose the edit
  'domain/cellComponents/components/utils/editList/download/fileDownload.ts',
  // The editing docs open beside the record being edited
  'domain/datasets/ui/editView/EditHint.vue',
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
