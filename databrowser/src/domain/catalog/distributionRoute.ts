// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { resolveViewer } from '../viewers/registry';
import { ViewerResolution } from '../viewers/types';
import { AccessQuery, computeAccessLocation } from './accessLocation';
import { adapterForFamily } from './adapters';
import { Distribution } from './types';

export type UnsupportedResolution = Exclude<
  ViewerResolution,
  { kind: 'viewer' }
>;

export class UnsupportedDistributionError extends Error {
  constructor(public readonly resolution: UnsupportedResolution) {
    super(
      resolution.kind === 'unsupported-nature'
        ? `The databrowser does not show ${resolution.nature} distributions of the standard "${resolution.standard}" yet`
        : resolution.kind === 'unsupported-format'
          ? `The databrowser has no view yet for this kind of "${resolution.standard}" feed`
          : `The standard "${resolution.standard}" is not supported by the databrowser`
    );
  }
}

export interface DistributionTarget {
  distributionId: string;
  domain: string;
  pathSegments: string[];
  query: AccessQuery;
}

/**
 * Where a configured body reads the records of a distribution: the API family
 * of its viewer, the path and the fixed query computed from the `accessURL`.
 * A viewer without a family reads the distribution itself and has no target.
 */
export const computeDistributionTarget = (
  distribution: Pick<Distribution, 'id' | 'standard' | 'nature' | 'accessURL'>,
  endpointURL?: string
): DistributionTarget | undefined => {
  const resolution = resolveViewer(distribution);
  if (resolution.kind !== 'viewer') {
    throw new UnsupportedDistributionError(resolution);
  }
  const { family } = resolution.viewer;
  if (family == null) {
    return undefined;
  }

  const { pathSegments, query } = computeAccessLocation(
    distribution.accessURL,
    endpointURL
  );

  return {
    distributionId: distribution.id,
    domain: adapterForFamily(family).domain,
    pathSegments,
    query,
  };
};
