// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CatalogPage } from './routeNames';

type CatalogQuery = Record<string, string | null | (string | null)[]>;

/**
 * Where the table of a distribution lives. The query is the API query state
 * of the table, the fixed query of the distribution is not part of it.
 */
export const computeCatalogTableLocation = (
  distributionId: string,
  query: CatalogQuery = {}
) => ({
  name: CatalogPage.TABLE,
  params: { distributionId },
  query,
});

export const computeCatalogRecordLocation = (
  distributionId: string,
  recordId: string,
  query: CatalogQuery = {}
) => ({
  name: CatalogPage.RECORD,
  params: { distributionId, recordId },
  query,
});
