// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockApis, stationCodes } from './support/mockApis';

// The range field of the charts page: a calendar in a popover, a sheet on a
// phone, that closes once a range is applied, refetches the chart and writes
// the range to the address

const distribution = 'parking-stations.sta.facilities-timeseries';
const chartsUrl = `/charts?v=2&p=${encodeURIComponent(
  `a:${distribution}@ParkingFacility~${stationCodes(3).join('!')}~free~600`
)}`;

const field = (page: Page) => page.locator('[data-test="range-field"]');
const dialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Choose a range' });
const focusedDay = (page: Page) =>
  page.locator('[data-reka-calendar-cell-trigger]:focus');

// A day the browser's calendar shows, `days` from today, as `YYYY-MM-DD`
const dayFromToday = (page: Page, days: number) =>
  page.evaluate((offset) => {
    const day = new Date();
    day.setDate(day.getDate() + offset);
    return [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, '0'),
      String(day.getDate()).padStart(2, '0'),
    ].join('-');
  }, days);

// A first visit shows the cookie banner over the lower part of the page
const openCharts = async (page: Page) => {
  await mockApis(page);
  await page.goto(chartsUrl);
  await page.getByRole('button', { name: 'Reject all' }).click();
  await expect(page.getByTestId('series-chart-line')).toHaveCount(3);
};

const historyRequestFrom = (page: Page) =>
  page.waitForRequest((request) =>
    /\/v2\/flat\/ParkingFacility\/free\/[^/]+\/[^/?]+\?/.test(request.url())
  );

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 700 },
]) {
  test.describe(`at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => openCharts(page));

    test('a range picked with the keyboard closes the picker, refetches the chart and goes into the address', async ({
      page,
    }) => {
      await field(page).click();
      await expect(dialog(page)).toBeVisible();
      // The calendar opens on the start of the range, yesterday for 24 h
      await expect(focusedDay(page)).toHaveAttribute(
        'data-value',
        await dayFromToday(page, -1)
      );

      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
      const start = await dayFromToday(page, -3);
      await expect(focusedDay(page)).toHaveAttribute('data-value', start);
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');

      const refetch = historyRequestFrom(page);
      await dialog(page).getByRole('button', { name: 'Apply' }).click();
      await expect(dialog(page)).toBeHidden();

      const from = new URL((await refetch).url()).pathname.split('/').at(-2)!;
      const startOfRange = await page.evaluate(
        (iso) => new Date(iso).toDateString(),
        from
      );
      expect(startOfRange).toBe(
        await page.evaluate(
          (day) => new Date(`${day}T12:00`).toDateString(),
          start
        )
      );
      await expect(page).toHaveURL(/[?&]t=[^&]+~[^&]+/);
      await expect(field(page)).not.toContainText('24 h');
      await expect(page.getByTestId('series-chart-line')).toHaveCount(3);
      await expect(field(page)).toBeFocused();
    });

    test('a preset applies and closes the picker', async ({ page }) => {
      await field(page).click();
      const refetch = historyRequestFrom(page);
      await dialog(page)
        .getByRole('button', { name: '3 d', exact: true })
        .click();
      await expect(dialog(page)).toBeHidden();
      await refetch;
      await expect(page).toHaveURL(/[?&]t=3d(&|$)/);
      await expect(field(page)).toContainText('3 d');
    });

    test('Esc and Cancel close the picker and keep the range', async ({
      page,
    }) => {
      await field(page).click();
      await expect(dialog(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog(page)).toBeHidden();

      await field(page).click();
      await dialog(page).getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page)).toBeHidden();
      expect(new URL(page.url()).searchParams.get('t')).toBeNull();
      await expect(field(page)).toContainText('24 h');
    });
  });
}

test.describe('at 1280×800', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => openCharts(page));

  test('two months show, the days past 5 from a picked start grey out and a mouse pick applies', async ({
    page,
  }) => {
    await field(page).click();
    await expect(dialog(page).locator('table')).toHaveCount(2);
    const start = await dayFromToday(page, -1);
    const day = (iso: string) =>
      dialog(page).locator(`[data-value="${iso}"]:not([data-outside-view])`);

    await day(start).click();
    await expect(day(await dayFromToday(page, 4))).not.toHaveAttribute(
      'data-disabled'
    );
    await expect(day(await dayFromToday(page, 5))).toHaveAttribute(
      'data-disabled'
    );
    await day(await dayFromToday(page, 0)).click();
    await dialog(page).getByRole('button', { name: 'Apply' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/[?&]t=[^&]+~[^&]+/);
  });

  test('a click outside closes the picker', async ({ page }) => {
    await field(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(1200, 700);
    await expect(dialog(page)).toBeHidden();
  });
});
