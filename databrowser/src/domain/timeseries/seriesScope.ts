// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { AccessQuery } from '../catalog/accessLocation';
import { computeDistributionTarget } from '../catalog/distributionRoute';
import type { Distribution } from '../catalog/types';

/**
 * The records a timeseries distribution holds: its station type and the
 * fixed query of its access URL, for example one origin's
 * `where=sorigin.eq.SBB` (ADR 0042 of the catalog). Every request of a
 * distribution's stations or series carries it; nothing reads its keys.
 */
export interface SeriesScope {
  stype: string;
  fixed: AccessQuery;
}

export const seriesScopeOf = (
  distribution: Pick<Distribution, 'id' | 'standard' | 'nature' | 'accessURL'>
): SeriesScope | undefined => {
  const stype = distribution.standard.entity;
  const target =
    stype == null ? undefined : computeDistributionTarget(distribution);
  return stype == null || target == null
    ? undefined
    : { stype, fixed: target.query };
};
