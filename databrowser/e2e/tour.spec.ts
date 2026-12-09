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
    await page.goto(`${chartsUrl}&tour=whats-new&step=charts-chart-1&tl=de`);
    // A first visit shows the cookie banner over the lower part of the page
    await page.getByRole('button', { name: 'Reject all' }).click();

    const confirm = page.locator('[data-tour-confirm]');
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Fortsetzen' }).click();

    await expect(popover(page)).toContainText('Teil 13 von 14');
    await expect(popover(page)).toContainText('Diagramm 1');
    await page.locator('[data-tour-next]').click();

    await expect.poll(() => step(page)).toBe('charts-add-series');
    if (width < 768) {
      await page.locator('[data-tour="charts-rail-toggle"]').click();
    }
    await page.locator('[data-tour="charts-add-series"]').click();

    await expect.poll(() => step(page)).toBe('charts-tab-timeseries');
    await expect(popover(page)).toContainText('Bei den Daten beginnen');
    await page.locator('[data-tour="add-series-tab-timeseries"]').click();

    await expect.poll(() => step(page)).toBe('charts-type-search');
    await expect(popover(page)).toBeVisible();
    expect(new URL(page.url()).searchParams.get('p')).toContain(
      'ParkingFacility~S001~free~600'
    );
  });
}
