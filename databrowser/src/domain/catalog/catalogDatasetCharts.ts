// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Capabilities, ViewerCatalogDataset } from './viewerContract';
import { resolveViewer } from './viewerLookup';

/**
 * What the charts page draws of a dataset's records, as the viewer of
 * the dataset declares it; nothing for one the databrowser cannot open.
 */
export const chartsOf = (
  catalogDataset: ViewerCatalogDataset
): Capabilities['charts'] => {
  const resolution = resolveViewer(catalogDataset);
  return resolution.kind === 'viewer'
    ? resolution.viewer.capabilities.charts
    : 'none';
};
