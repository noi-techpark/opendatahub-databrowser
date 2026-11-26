// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Writes the distributions of the standards the databrowser claims from the
// catalog API to a JSON file, the input of the view registry coverage test.
//
//   node scripts/catalog-snapshot.mjs [output file]
//
// CATALOG_API_URL selects the catalog, the default is the production catalog.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const defaultSnapshotPath = resolve(
  import.meta.dirname,
  '../src/domain/datasets/config/registry/__fixtures__/catalog-distributions.json'
);

const standards = ['opendatahub-content', 'opendatahub-timeseries'];
const lifecycles = ['beta', 'supported', 'deprecated'];

export const fetchDistributions = async (
  catalogApiUrl = process.env.CATALOG_API_URL ||
    process.env.VITE_APP_CATALOG_API_URL ||
    'https://catalog.opendatahub.com/v1'
) => {
  const base = catalogApiUrl.replace(/\/+$/, '');
  const items = [];
  const pagesize = 200;
  let pagenumber = 1;
  let totalPages = 1;
  do {
    const params = new URLSearchParams({
      pagenumber: String(pagenumber),
      pagesize: String(pagesize),
    });
    standards.forEach((standard) => params.append('standard', standard));
    lifecycles.forEach((lifecycle) => params.append('lifecycle', lifecycle));
    const response = await fetch(`${base}/distributions?${params}`);
    if (!response.ok) {
      throw new Error(`${response.url} answered ${response.status}`);
    }
    const page = await response.json();
    items.push(...page.items);
    totalPages = page.totalPages ?? 1;
    pagenumber += 1;
  } while (pagenumber <= totalPages);

  return items.sort((a, b) => a.id.localeCompare(b.id));
};

export const writeSnapshot = async (output = defaultSnapshotPath) => {
  const items = await fetchDistributions();
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify({ items }, null, 2)}\n`);
  return { output, count: items.length };
};

if (import.meta.filename === process.argv[1]) {
  const { output, count } = await writeSnapshot(process.argv[2]);
  console.log(`Wrote ${count} distributions to ${output}`);
}
