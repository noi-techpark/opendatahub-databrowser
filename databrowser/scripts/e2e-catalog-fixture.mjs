// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Cuts a recorded catalog list of datasets down to the browser tests'
// fixture, e2e/fixtures/catalog-datasets.json: the real records, fewer.
//
//   curl -s "$CATALOG_API_URL/datasets?pagesize=1000&lifecycle=beta&lifecycle=supported&lifecycle=deprecated" > full.json
//   node scripts/e2e-catalog-fixture.mjs full.json
//
// Kept are the datasets the tests name, so "sta" still finds parking,
// public transport and weather and a parking table opens, then one supported
// dataset of each of the first collections by id, so the list of Choose
// data overflows its panel even at 1790×900.

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const output = resolve(
  import.meta.dirname,
  '../e2e/fixtures/catalog-datasets.json'
);

const named = [
  'parking-stations.sta.facilities-timeseries',
  'parking-stations.sta.facilities-static',
  'parking-stations.bolzano.timeseries',
  'sta-public-transport.siri-vm',
  'sta-public-transport.gtfs-rt-vehicle-positions-json',
  'sta-public-transport.netex',
  'weather-stations.bolzano.timeseries',
];
const collectionCount = 24;

const [input] = process.argv.slice(2);
if (input == null) {
  console.error('usage: node scripts/e2e-catalog-fixture.mjs <full.json>');
  process.exit(1);
}

const { items } = JSON.parse(readFileSync(input, 'utf8'));
const byId = (a, b) => a.id.localeCompare(b.id);

const missing = named.filter((id) => !items.some((item) => item.id === id));
if (missing.length > 0) {
  console.error(`not in the recording: ${missing.join(', ')}`);
  process.exit(1);
}

const kept = items.filter(({ id }) => named.includes(id));
const collections = new Set(kept.map(({ collectionId }) => collectionId));
for (const item of [...items].sort(byId)) {
  if (collections.size >= collectionCount) break;
  if (collections.has(item.collectionId) || item.lifecycle !== 'supported')
    continue;
  collections.add(item.collectionId);
  kept.push(item);
}
kept.sort(byId);

writeFileSync(
  output,
  `${JSON.stringify(
    {
      items: kept,
      pagenumber: 1,
      pagesize: 200,
      total: kept.length,
      totalPages: 1,
    },
    null,
    2
  )}\n`
);
console.log(`${kept.length} datasets of ${collections.size} collections`);
