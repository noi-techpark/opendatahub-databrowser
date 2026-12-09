// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test, type Page } from '@playwright/test';
import { mockApis } from './support/mockApis';

// On a phone the tool box covers the whole table. A panel left open on one
// view must not come back on the next as a page-wide overlay without its
// content and its close control

const catalogDataset = 'parking-stations.sta.facilities-timeseries';
const tableUrl = `/catalog/datasets/${catalogDataset}`;
const recordUrl = `${tableUrl}/records/ParkingFacility~S001~free~600`;

// In-app navigation keeps the app's state, as a link or Back does
const navigate = (page: Page, url: string) =>
  page.evaluate(async (to) => {
    const app = (
      document.querySelector('#app') as unknown as {
        __vue_app__: {
          config: {
            globalProperties: { $router: { push: (to: string) => unknown } };
          };
        };
      }
    ).__vue_app__;
    await app.config.globalProperties.$router.push(to);
  }, url);

test.use({ viewport: { width: 390, height: 800 } });

test('a filter panel left open on a table leaves no overlay on the next table', async ({
  page,
}) => {
  await mockApis(page);
  await page.goto(tableUrl);
  await expect(page.locator('table tbody tr')).not.toHaveCount(0);

  await page.getByRole('button', { name: 'Filters' }).click();
  await expect(
    page.locator('[data-test="mobile-close-toolBox"]')
  ).toBeVisible();

  await navigate(page, recordUrl);
  await expect(page.getByText('Parking S001').first()).toBeVisible();
  await navigate(page, `${tableUrl}?pagesize=25`);
  await expect(page.locator('table tbody tr').first()).toBeVisible();

  await expect(page.locator('[data-test="mobile-close-toolBox"]')).toHaveCount(
    0
  );
  await page.locator('table tbody tr a').first().click();
  await expect(page).toHaveURL(/\/records\//);
});
