// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Entry } from './search';

// A record picked on the map or among the search results. `featureId` is the
// record's id in its source, the id of its record page; `kind` is what the
// source calls it, the station type of a timeseries station
export interface HomeSelection {
  distributionId: string;
  featureId: string;
  title: string;
  kind?: string;
  point?: [number, number];
}

export const entrySelection = (entry: Entry): HomeSelection => ({
  distributionId: entry.distributionId,
  featureId: entry.id,
  title: entry.title || entry.code || entry.id,
  kind: entry.kind,
  point: entry.point,
});
