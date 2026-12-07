// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CatalogPage } from './routeNames';

type CatalogQuery = Record<string, string | null | (string | null)[]>;

/**
 * Where the table of a dataset lives. The query is the API query state
 * of the table, the fixed query of the dataset is not part of it.
 */
export const computeCatalogTableLocation = (
  catalogDatasetId: string,
  query: CatalogQuery = {}
) => ({
  name: CatalogPage.TABLE,
  params: { catalogDatasetId },
  query,
});

export const computeCatalogRecordLocation = (
  catalogDatasetId: string,
  recordId: string,
  query: CatalogQuery = {}
) => ({
  name: CatalogPage.RECORD,
  params: { catalogDatasetId, recordId },
  query,
});
