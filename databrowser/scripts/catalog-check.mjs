// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Runs the view registry coverage test and the viewer tests against the live
// catalog instead of the committed snapshot. Used by the scheduled workflow
// and the release job.
//
//   CATALOG_API_URL=https://... npm run catalog:check

import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeSnapshot } from './catalog-snapshot.mjs';

const directory = mkdtempSync(join(tmpdir(), 'catalog-snapshot-'));
const { output, count } = await writeSnapshot(
  join(directory, 'catalog-distributions.json')
);
console.log(`Checking ${count} live distributions`);

const result = spawnSync(
  'npx',
  [
    'vitest',
    'run',
    'src/domain/datasets/config/registry',
    'src/domain/viewers',
  ],
  {
    stdio: 'inherit',
    env: { ...process.env, CATALOG_SNAPSHOT: output },
  }
);
process.exit(result.status ?? 1);
