// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from '@playwright/test';
import { mockApis, type MockCatalogDataset } from './support/mockApis';

// The list page of every viewer offers the pin; the console is set in the
// build of the browser tests (VITE_APP_CONSOLE_URL)

const dataset = (
  id: string,
  standard: MockCatalogDataset['standard'],
  nature: MockCatalogDataset['nature'],
  mediaType: string
): MockCatalogDataset => ({
  id,
  standard,
  nature,
  mediaType,
  accessURL: `https://feeds.example.org/${id}`,
});

const catalogDatasets = [
  dataset(
    'accommodation.main',
    { name: 'opendatahub-content', entity: 'Accommodation', version: 'v1' },
    'static',
    'application/json'
  ),
  dataset(
    'parking-stations.main.inventory',
    { name: 'opendatahub-timeseries', entity: 'ParkingStation', version: 'v2' },
    'static',
    'application/json'
  ),
  dataset(
    'parking-stations.main.timeseries',
    { name: 'opendatahub-timeseries', entity: 'ParkingStation', version: 'v2' },
    'realtime',
    'application/json'
  ),
  dataset('transit.gtfs', { name: 'gtfs' }, 'static', 'application/zip'),
  dataset('transit.netex', { name: 'netex' }, 'static', 'application/zip'),
  dataset('bike-sharing.main', { name: 'gbfs' }, 'static', 'application/json'),
  dataset(
    'transit.vehicles',
    { name: 'gtfs-rt', entity: 'VehiclePosition' },
    'realtime',
    'application/json'
  ),
  dataset(
    'transit.trips',
    { name: 'gtfs-rt', entity: 'TripUpdate' },
    'realtime',
    'application/x-protobuf'
  ),
  dataset(
    'transit.alerts',
    { name: 'gtfs-rt', entity: 'Alert' },
    'realtime',
    'application/json'
  ),
  dataset(
    'transit.siri-vm',
    { name: 'siri', entity: 'VM' },
    'realtime',
    'application/xml'
  ),
  dataset(
    'transit.siri-et',
    { name: 'siri', entity: 'ET' },
    'realtime',
    'application/json'
  ),
  dataset(
    'transit.siri-sx',
    { name: 'siri', entity: 'SX' },
    'realtime',
    'application/xml'
  ),
];

const viewports = [
  { width: 1280, height: 800 },
  { width: 390, height: 800 },
];

for (const viewport of viewports) {
  test.describe(`at ${viewport.width}px`, () => {
    test.use({ viewport });

    for (const { id } of catalogDatasets) {
      test(`the list page of ${id} offers the pin`, async ({ page }) => {
        await mockApis(page, { catalogDatasets });
        await page.goto(`/catalog/datasets/${id}`);
        await expect(
          page.locator('[data-test="pin-to-dashboard"]')
        ).toBeVisible();
      });
    }
  });
}
