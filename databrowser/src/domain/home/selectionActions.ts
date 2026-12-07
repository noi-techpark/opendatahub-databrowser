// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RouteLocationRaw } from 'vue-router';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from '../catalog/catalogLocation';
import type { CatalogDatasetSummary } from '../catalog/types';
import { resolveViewer } from '../viewers/registry';
import type { HomeSelection } from './selection';

type OpenAction = 'openEntry' | 'openCatalogDataset';

// A record of a standard without a record viewer opens its dataset
// instead, and so does a record of a dataset the catalog summaries do
// not hold: its page is the one location known without them
export function selectionActions(
  selection: HomeSelection,
  summary: CatalogDatasetSummary | undefined
) {
  const table = computeCatalogTableLocation(selection.catalogDatasetId);
  const resolution = summary == null ? undefined : resolveViewer(summary);
  const viewer = resolution?.kind === 'viewer' ? resolution.viewer : undefined;
  const open: { label: OpenAction; location: RouteLocationRaw } =
    viewer?.body.record != null
      ? {
          label: 'openEntry',
          location: computeCatalogRecordLocation(
            selection.catalogDatasetId,
            selection.featureId
          ),
        }
      : { label: 'openCatalogDataset', location: table };
  const station =
    viewer?.capabilities.charts === 'stations' && selection.kind != null
      ? { stype: selection.kind, scode: selection.featureId }
      : undefined;
  return { open, station };
}
