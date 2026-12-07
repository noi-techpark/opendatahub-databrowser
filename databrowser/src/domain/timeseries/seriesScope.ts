// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { AccessQuery } from '../catalog/accessLocation';
import { computeCatalogDatasetTarget } from '../catalog/catalogDatasetRoute';
import type { CatalogDataset } from '../catalog/types';

/**
 * The records a timeseries dataset holds: its station type and the
 * fixed query of its access URL, for example one origin's
 * `where=sorigin.eq.SBB` (ADR 0042 of the catalog). Every request of a
 * dataset's stations or series carries it; nothing reads its keys.
 */
export interface SeriesScope {
  stype: string;
  fixed: AccessQuery;
}

export const seriesScopeOf = (
  catalogDataset: Pick<
    CatalogDataset,
    'id' | 'standard' | 'nature' | 'accessURL'
  >
): SeriesScope | undefined => {
  const stype = catalogDataset.standard.entity;
  const target =
    stype == null ? undefined : computeCatalogDatasetTarget(catalogDataset);
  return stype == null || target == null
    ? undefined
    : { stype, fixed: target.query };
};
