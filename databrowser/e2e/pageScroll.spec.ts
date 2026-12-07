// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from '@playwright/test';
import { mockApis, stationCodes } from './support/mockApis';
import {
  assertNothingOverflowsSideways,
  assertOnlyPanelsScroll,
} from './support/scrollInventory';

// A fill page is as tall as the window and only its panels scroll. Content
// that escapes the panel meant to scroll it, as the visually hidden inputs of
// a long list, must not stretch the frame, which would scroll the whole page
// and the header with it

const catalogDataset = 'parking-stations.sta.facilities-timeseries';

const chartsUrl = () => {
  const series = `a:${catalogDataset}@ParkingFacility~${stationCodes(100).join('!')}~free~600`;
  return `/charts?v=2&p=${encodeURIComponent(series)}&tb=add&a.tab=ts&a.tq=free&a.t=free`;
};

const viewports = [
  { width: 1280, height: 800 },
  { width: 375, height: 700 },
];

for (const viewport of viewports) {
  test.describe(`at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await mockApis(page);
    });

    test('the charts page with 100 series and the add drawer open scrolls only its panels', async ({
      page,
    }) => {
      await page.goto(chartsUrl());
      await expect(page.getByTestId('series-chart-line')).toHaveCount(100);
      const list = page.locator('[data-test="add-series-list"]');
      await expect(list.locator('input[type="checkbox"]')).not.toHaveCount(0);
      expect(
        await list.evaluate((panel) => panel.scrollHeight > panel.clientHeight),
        'the drawer lists more stations than it can show'
      ).toBe(true);

      await assertOnlyPanelsScroll(page, [
        '[data-test="charts-rail-panel"]',
        '[data-test="charts-main"]',
        '[data-test="add-series-list"]',
        '[data-testid="chart-legend"]',
      ]);
    });

    test('a table view scrolls only its panels', async ({ page }) => {
      await page.goto(`/catalog/datasets/${catalogDataset}`);
      await expect(page.locator('table tbody tr')).not.toHaveCount(0);

      await assertOnlyPanelsScroll(page, ['[data-test="table-panel"]']);
    });

    test('a detail view scrolls only its panels', async ({ page }) => {
      await page.goto(
        `/catalog/datasets/${catalogDataset}/records/ParkingFacility~S001~free~600`
      );
      await expect(page.getByText('Parking S001').first()).toBeVisible();

      await assertOnlyPanelsScroll(page, ['[data-test="detail-panel"]']);
    });
  });
}

// The page that chooses data: the rail of facets and the selector's list are
// its panels, and nothing is cut off at the right edge, as the search button
// and the cards were at 1790 px; the list spans the width beside the rail
const chooseViewports = [
  { width: 1280, height: 800 },
  { width: 1790, height: 900 },
  { width: 1910, height: 1000 },
  { width: 375, height: 700 },
];

for (const viewport of chooseViewports) {
  test.describe(`choosing data at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await mockApis(page);
    });

    test('scrolls only the rail and the list, and nothing overflows sideways', async ({
      page,
    }) => {
      await page.goto('/catalog/datasets');
      const list = page.locator('[data-test="collection-picker-list"]');
      await expect(list.locator('[role=treeitem]')).not.toHaveCount(0);
      await expect
        .poll(
          () =>
            list.evaluate((panel) => panel.scrollHeight > panel.clientHeight),
          { message: 'the list holds more collections than it can show' }
        )
        .toBe(true);

      await assertOnlyPanelsScroll(page, [
        '[data-test="choose-data"] > aside',
        '[data-test="collection-picker-list"]',
      ]);
      await assertNothingOverflowsSideways(page);
    });
  });
}
