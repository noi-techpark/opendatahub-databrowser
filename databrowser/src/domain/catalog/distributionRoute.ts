// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { AccessQuery, computeAccessLocation } from './accessLocation';
import { adapterForStandard } from './adapters';
import { Distribution } from './types';

export class UnsupportedStandardError extends Error {
  constructor(public readonly standardName: string) {
    super(`The standard "${standardName}" is not supported by the databrowser`);
  }
}

export interface DistributionTarget {
  distributionId: string;
  domain: string;
  pathSegments: string[];
  query: AccessQuery;
}

/**
 * Where the databrowser reads the records of a distribution: the adapter's
 * API family, the path and the fixed query computed from the `accessURL`.
 */
export const computeDistributionTarget = (
  distribution: Pick<Distribution, 'id' | 'standard' | 'accessURL'>,
  endpointURL?: string
): DistributionTarget => {
  const adapter = adapterForStandard(distribution.standard.name);
  if (adapter == null) {
    throw new UnsupportedStandardError(distribution.standard.name);
  }

  const { pathSegments, query } = computeAccessLocation(
    distribution.accessURL,
    endpointURL
  );

  return {
    distributionId: distribution.id,
    domain: adapter.domain,
    pathSegments,
    query,
  };
};
