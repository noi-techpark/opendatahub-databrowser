// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The native catalog routes: the table before a distribution is chosen, a
 * distribution's table, and one of its records.
 */
export const CatalogPage = {
  PICK: 'CatalogPickPage',
  TABLE: 'CatalogDistributionPage',
  RECORD: 'CatalogRecordPage',
} as const;

export const isCatalogRouteName = (name: unknown): boolean =>
  name === CatalogPage.TABLE || name === CatalogPage.RECORD;
