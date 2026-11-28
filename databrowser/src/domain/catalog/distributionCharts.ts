// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { resolveViewer } from '../viewers/registry';
import type { Capabilities, ViewerDistribution } from '../viewers/types';

/**
 * What the charts page draws of a distribution's records, as the viewer of
 * the distribution declares it; nothing for one the databrowser cannot open.
 */
export const chartsOf = (
  distribution: ViewerDistribution
): Capabilities['charts'] => {
  const resolution = resolveViewer(distribution);
  return resolution.kind === 'viewer'
    ? resolution.viewer.capabilities.charts
    : 'none';
};
