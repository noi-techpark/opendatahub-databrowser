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

test('"sta" with Mobility checked lists only the mobility collections it finds, and Enter opens a table', async ({
  page,
}) => {
  await page.goto('/catalog/datasets');
  // The box is visually hidden behind its label, which takes the press
  await page.locator('[data-test="facet-category-mobility"]').click();
  await expect(page).toHaveURL(/cat=mobility/);
  await page.locator('[data-test="collection-picker-search"]').fill('sta');
  await expect(page).toHaveURL(/q=sta/);

  const collections = page.locator('[data-test^="collection-option-"]');
  await expect(collections.first()).toBeVisible();
  const listed = await collections.evaluateAll((rows) =>
    rows.map((row) => row.getAttribute('data-test'))
  );
  expect(listed).toContain('collection-option-parking-stations');
  expect(listed).toContain('collection-option-sta-public-transport');
  // Stations of the weather are found by "sta" but are not mobility
  expect(listed).not.toContain('collection-option-weather-stations');
  for (const row of await collections.all()) {
    await expect(row).toContainText('Mobility');
    await expect(row.locator('[data-test="highlight"]').first()).toBeVisible();
  }

  const search = page.locator('[data-test="collection-picker-search"]');
  // Down to the first dataset of the first collection, an open group
  await search.press('ArrowDown');
  await search.press('ArrowDown');
  const active = await search.getAttribute('aria-activedescendant');
  const catalogDataset = await page
    .locator(`[id="${active}"]`)
    .getAttribute('data-test');
  const id = catalogDataset?.replace(/^catalog-dataset-option-/, '');
  expect(id).toBeTruthy();
  await search.press('Enter');
  await expect(page).toHaveURL(
    new RegExp(`/catalog/datasets/${id?.replaceAll('.', '\\.')}`)
  );
});
