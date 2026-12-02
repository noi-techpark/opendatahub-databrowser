// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from '@playwright/test';
import { mockApis } from './support/mockApis';

// The page that chooses data lists the recorded catalog (e2e/fixtures) in
// the selector of the table header, narrowed by its facets

test.use({ viewport: { width: 1280, height: 800 } });

test.beforeEach(async ({ page }) => {
  await mockApis(page);
});

test('"sta" with Mobility checked lists only the mobility datasets it finds, and Enter opens a table', async ({
  page,
}) => {
  await page.goto('/catalog/distributions');
  // The box is visually hidden behind its label, which takes the press
  await page.locator('[data-test="facet-category-mobility"]').click();
  await expect(page).toHaveURL(/cat=mobility/);
  await page.locator('[data-test="dataset-picker-search"]').fill('sta');
  await expect(page).toHaveURL(/q=sta/);

  const datasets = page.locator('[data-test^="dataset-option-"]');
  await expect(datasets.first()).toBeVisible();
  const listed = await datasets.evaluateAll((rows) =>
    rows.map((row) => row.getAttribute('data-test'))
  );
  expect(listed).toContain('dataset-option-parking-stations');
  expect(listed).toContain('dataset-option-sta-public-transport');
  // Stations of the weather are found by "sta" but are not mobility
  expect(listed).not.toContain('dataset-option-weather-stations');
  for (const row of await datasets.all()) {
    await expect(row).toContainText('Mobility');
    await expect(row.locator('[data-test="highlight"]').first()).toBeVisible();
  }

  const search = page.locator('[data-test="dataset-picker-search"]');
  // Down to the first distribution of the first dataset, an open group
  await search.press('ArrowDown');
  await search.press('ArrowDown');
  const active = await search.getAttribute('aria-activedescendant');
  const distribution = await page
    .locator(`[id="${active}"]`)
    .getAttribute('data-test');
  const id = distribution?.replace(/^distribution-option-/, '');
  expect(id).toBeTruthy();
  await search.press('Enter');
  await expect(page).toHaveURL(
    new RegExp(`/catalog/distributions/${id?.replaceAll('.', '\\.')}`)
  );
});
