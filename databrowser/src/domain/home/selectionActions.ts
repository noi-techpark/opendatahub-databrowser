// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RouteLocationRaw } from 'vue-router';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from '../catalog/catalogLocation';
import type { DistributionSummary } from '../catalog/types';
import { liveFeed } from '../live/liveFeed';
import { resolveViewer } from '../viewers/registry';
import { timeseriesStationsViewer } from '../viewers/timeseries';
import type { HomeSelection } from './selection';

type OpenAction = 'openEntry' | 'openFeed' | 'openDistribution';

// A live vehicle has no record page, nor has a record of a standard without
// a record viewer; both open their distribution instead. So does a record of
// a distribution the catalog summaries do not hold: its page is the one
// location known without them
export function selectionActions(
  selection: HomeSelection,
  summary: DistributionSummary | undefined
) {
  const table = computeCatalogTableLocation(selection.distributionId);
  const resolution = summary == null ? undefined : resolveViewer(summary);
  const viewer = resolution?.kind === 'viewer' ? resolution.viewer : undefined;
  const open: { label: OpenAction; location: RouteLocationRaw } =
    summary != null && liveFeed(summary) != null
      ? { label: 'openFeed', location: table }
      : viewer?.body.record != null
        ? {
            label: 'openEntry',
            location: computeCatalogRecordLocation(
              selection.distributionId,
              selection.featureId
            ),
          }
        : { label: 'openDistribution', location: table };
  const station =
    viewer === timeseriesStationsViewer && selection.kind != null
      ? { stype: selection.kind, scode: selection.featureId }
      : undefined;
  return { open, station };
}
