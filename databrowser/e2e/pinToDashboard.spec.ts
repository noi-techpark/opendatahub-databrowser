// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test, type Page } from '@playwright/test';
import { mockApis, type MockCatalogDataset } from './support/mockApis';

// The list page of every viewer offers the pin with the address of the page as
// it is, its state in the query; a record or an edit page does not. The
// button needs the console origin in the build (VITE_APP_CONSOLE_URL).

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

// What a viewer keeps in its URL state, one key of its own
const cases: { dataset: MockCatalogDataset; state: string }[] = [
  {
    dataset: dataset(
      'accommodation.main',
      { name: 'opendatahub-content', entity: 'Accommodation', version: 'v1' },
      'static',
      'application/json'
    ),
    state: 'rawfilter=eq(Active,true)&searchfilter=hotel',
  },
  {
    dataset: dataset(
      'parking-stations.main.inventory',
      {
        name: 'opendatahub-timeseries',
        entity: 'ParkingStation',
        version: 'v2',
      },
      'static',
      'application/json'
    ),
    state: 'where=sactive.eq.true&searchfilter=Laurin',
  },
  {
    dataset: dataset(
      'parking-stations.main.timeseries',
      {
        name: 'opendatahub-timeseries',
        entity: 'ParkingStation',
        version: 'v2',
      },
      'realtime',
      'application/json'
    ),
    state: 'where=sactive.eq.true',
  },
  {
    dataset: dataset(
      'transit.gtfs',
      { name: 'gtfs' },
      'static',
      'application/zip'
    ),
    state: 'q=bus',
  },
  {
    dataset: dataset(
      'transit.netex',
      { name: 'netex' },
      'static',
      'application/zip'
    ),
    state: 'q=bus',
  },
  {
    dataset: dataset(
      'bike-sharing.main',
      { name: 'gbfs' },
      'static',
      'application/json'
    ),
    state: 'tab=vehicles',
  },
  {
    dataset: dataset(
      'transit.vehicles',
      { name: 'gtfs-rt', entity: 'VehiclePosition' },
      'realtime',
      'application/json'
    ),
    state: 'sort=age',
  },
  {
    dataset: dataset(
      'transit.trips',
      { name: 'gtfs-rt', entity: 'TripUpdate' },
      'realtime',
      'application/x-protobuf'
    ),
    state: 'delay=5',
  },
  {
    dataset: dataset(
      'transit.alerts',
      { name: 'gtfs-rt', entity: 'Alert' },
      'realtime',
      'application/json'
    ),
    state: 'active=1',
  },
  {
    dataset: dataset(
      'transit.siri-vm',
      { name: 'siri', entity: 'VM' },
      'realtime',
      'application/xml'
    ),
    state: 'sort=age',
  },
  {
    dataset: dataset(
      'transit.siri-et',
      { name: 'siri', entity: 'ET' },
      'realtime',
      'application/json'
    ),
    state: 'delay=5',
  },
  {
    dataset: dataset(
      'transit.siri-sx',
      { name: 'siri', entity: 'SX' },
      'realtime',
      'application/xml'
    ),
    state: 'active=1',
  },
];

const catalogDatasets = cases.map(({ dataset }) => dataset);

const pin = (page: Page) => page.locator('[data-test="pin-to-dashboard"]');

// The payload of the pin link: UTF-8 JSON in base64url (pinLink.ts), in the
// fragment of the link
const pinned = async (page: Page) => {
  const href = (await pin(page).locator('a').getAttribute('href')) ?? '';
  const params = new URLSearchParams(new URL(href).hash.slice(1));
  const payload = Buffer.from(params.get('payload') ?? '', 'base64url');
  return {
    tool: params.get('tool'),
    kind: params.get('kind'),
    ...(JSON.parse(payload.toString('utf8')) as { label: string; url: string }),
  };
};

// The address bar as the console is given it: no trailing slash on the path
const addressOf = (page: Page) => page.url().replace(/\/+(?=[?#]|$)/, '');

// One gate for the file: a build without the console origin fails here once,
// saying why, instead of in every test. The first page load of the preview
// server is slow, hence the longer timeout.
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  try {
    await mockApis(page, { catalogDatasets });
    await page.goto(
      new URL(
        `/catalog/datasets/${catalogDatasets[0].id}`,
        test.info().project.use.baseURL
      ).href
    );
    await expect(
      pin(page),
      'no pin on a list page: build the app with VITE_APP_CONSOLE_URL set (databrowser/README.md, Browser tests)'
    ).toBeVisible({ timeout: 20_000 });
  } finally {
    await page.close();
  }
});

const viewports = [
  { width: 1280, height: 800 },
  { width: 390, height: 800 },
];

for (const viewport of viewports) {
  test.describe(`at ${viewport.width}px`, () => {
    test.use({ viewport });

    for (const {
      dataset: { id },
      state,
    } of cases) {
      test(`the list page of ${id} pins its address and state`, async ({
        page,
      }) => {
        await mockApis(page, { catalogDatasets });
        const path = `/catalog/datasets/${id}`;
        await page.goto(`${path}?${state}`);
        await expect(pin(page)).toBeVisible();

        const origin = new URL(page.url()).origin;
        await expect
          .poll(async () => (await pinned(page)).url === addressOf(page))
          .toBe(true);
        const { url, tool, kind } = await pinned(page);
        expect([tool, kind]).toEqual(['databrowser', 'table-view']);
        expect(new URL(url).origin).toBe(origin);
        expect(new URL(url).pathname).toBe(path);
        for (const [key, value] of new URLSearchParams(state)) {
          expect(new URL(url).searchParams.get(key)).toBe(value);
        }
      });
    }

    test('a record page has no pin', async ({ page }) => {
      await mockApis(page);
      await page.goto(
        '/catalog/datasets/parking-stations.sta.facilities-timeseries/records/ParkingFacility~S001~free~600'
      );
      await expect(page.getByText('Parking S001').first()).toBeVisible();
      await expect(pin(page)).toHaveCount(0);
    });

    test('an edit page has no pin', async ({ page }) => {
      await mockApis(page, { catalogDatasets });
      await page.goto(
        '/dataset/edit/tourism/v1/Accommodation/E2E?catalogDatasetId=accommodation.main'
      );
      await expect(page.locator('main header')).toBeVisible();
      await expect(pin(page)).toHaveCount(0);
    });
  });
}
