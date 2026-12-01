// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import { CatalogPage } from './domain/catalog/routeNames';
import { HomePageName } from './domain/home/homeRoute';
import { router } from './routes';

it('opens the map at the root', () => {
  expect(router.resolve('/').name).toBe(HomePageName);
});

it('has no home preview route', () => {
  expect(router.hasRoute('HomePreviewPage')).toBe(false);
});

it('has no route at the old home preview address', () => {
  expect(router.getRoutes().map(({ path }) => path)).not.toContain(
    '/home-preview'
  );
});

it('opens the table with no distribution chosen at an address of its own', () => {
  expect(router.resolve('/catalog/distributions').name).toBe(CatalogPage.PICK);
});
