// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockApis } from './support/mockApis';

// The What's new tour in the built app, every API mocked: a link with the tour
// keys asks first, then the steps of the charts page follow the person's
// actions. The steps that name test data (route 110, station 105) run against
// the test APIs, outside these tests

test.skip(
  process.env.VITE_APP_TOUR !== 'true',
  'the build has no tour (VITE_APP_TOUR)'
);

const chartsUrl = `/charts?v=2&p=${encodeURIComponent(
  'a:parking-stations.sta.facilities-timeseries@ParkingFacility~S001~free~600'
)}`;

const step = (page: Page) => new URL(page.url()).searchParams.get('step');
const popover = (page: Page) => page.locator('[data-tour-popover]');

for (const width of [1280, 390]) {
  test(`walks the first charts steps at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
    await mockApis(page);
    await page.goto(`${chartsUrl}&tour=whats-new&step=charts-add-series&tl=de`);
    // A first visit shows the cookie banner over the lower part of the page
    await page.getByRole('button', { name: 'Reject all' }).click();

    const confirm = page.locator('[data-tour-confirm]');
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Fortsetzen' }).click();

    await expect(popover(page)).toContainText('Teil 13 von 14');
    // A phone folds the series list: the step points at its bar first
    if (width < 768) {
      await expect(popover(page)).toContainText('Tippen Sie auf diese Leiste.');
      await page.locator('[data-tour="charts-rail-toggle"]').click();
    }
    await expect(popover(page)).toContainText(
      'Klicken Sie auf „Add new time series“.'
    );
    await expect(
      popover(page).getByRole('button', { name: 'Diesen Schritt überspringen' })
    ).toBeVisible();
    await page.locator('[data-tour="charts-add-series"]').click();

    await expect.poll(() => step(page)).toBe('charts-tab-timeseries');
    await expect(popover(page)).toContainText('Wählen Sie „By timeseries“.');
    await page.locator('[data-tour="add-series-tab-timeseries"]').click();

    await expect.poll(() => step(page)).toBe('charts-type-search');
    await page
      .locator('[data-tour="type-search"] input')
      .fill('echarging-plug-status-ocpi');
    // A typing step waits for Next
    expect(step(page)).toBe('charts-type-search');
    await page.locator('[data-tour-next]').click();
    await expect.poll(() => step(page)).toBe('charts-type-open');
    // The charts the person had stay in the address through the steps
    expect(new URL(page.url()).searchParams.get('p')).toContain(
      'ParkingFacility~S001~free~600'
    );
  });
}
