// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computeAccessLocation } from '../catalog/accessLocation';
import { DistributionSummary } from '../catalog/types';
import {
  UserSettingTableViewConfig,
  UserSettingsViews,
  ViewChoice,
} from './types';
import { customChoice, mergeTableViews } from './viewSettings';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isMetaDataId = (key: string) => uuidPattern.test(key);

// What the old `/v1/MetaData` record of an id says about its API call
export interface LegacyMetaData {
  pathSegments: string[];
  apiFilter: Record<string, string>;
}

export interface MigrationInput {
  views: UserSettingsViews;
  // Value of the old global `preferredDatasetSource`
  preferredDatasetSource: string | undefined;
  distributions: DistributionSummary[];
  // MetaData id -> its record, absent when MetaData no longer lists it
  metaData: Record<string, LegacyMetaData | undefined>;
  // MetaData id -> catalog dataset id, resolved through the dataset aliases
  datasetOfAlias: Record<string, string | undefined>;
}

const candidatesForPath = (
  distributions: DistributionSummary[],
  pathSegments: string[],
  fixedQueryAllowed: (query: Record<string, string | string[]>) => boolean
) =>
  distributions.filter((distribution) => {
    const access = computeAccessLocation(distribution.accessURL);
    return (
      access.pathSegments.join('/') === pathSegments.join('/') &&
      fixedQueryAllowed(access.query)
    );
  });

/**
 * Re-key the old column sets to catalog distributions.
 *
 * - A MetaData id resolves through the dataset alias to a dataset, then to its
 *   distribution with the MetaData record's path whose fixed query is part of
 *   the record's filter.
 * - A path key resolves to the distribution with that path and no fixed query.
 * - Several old keys on one distribution are concatenated, the first key's
 *   active column set stays active.
 * - Keys with several candidates, and MetaData ids with none, move to
 *   `unassigned`. A path key that no distribution has stays as it is: it
 *   still keys the legacy path routes the catalog does not know.
 */
export const migrateViews = (
  input: MigrationInput
): { views: UserSettingsViews; viewsAssigned: number } => {
  const { views, distributions } = input;
  const tableView: Record<string, UserSettingTableViewConfig> = {};
  const unassigned: Record<string, UserSettingTableViewConfig> = {
    ...views.unassigned,
  };
  const active: Record<string, ViewChoice> = { ...views.active };
  let viewsAssigned = 0;

  const assign = (target: string, config: UserSettingTableViewConfig) => {
    const present = tableView[target];
    tableView[target] =
      present == null ? config : mergeTableViews(present, config);
  };

  for (const [oldKey, config] of Object.entries(views.tableView)) {
    let candidates: DistributionSummary[] | undefined;

    if (isMetaDataId(oldKey)) {
      const record = input.metaData[oldKey];
      const datasetId = input.datasetOfAlias[oldKey];
      candidates =
        record == null || datasetId == null
          ? []
          : candidatesForPath(
              distributions.filter((d) => d.datasetId === datasetId),
              record.pathSegments,
              (query) =>
                Object.entries(query).every(
                  ([key, value]) => record.apiFilter[key] === value
                )
            );
      if (candidates.length !== 1) {
        unassigned[oldKey] = config;
        continue;
      }
    } else {
      candidates = candidatesForPath(
        distributions,
        oldKey.split('/'),
        (query) => Object.keys(query).length === 0
      );
      if (candidates.length === 0) {
        tableView[oldKey] = config;
        continue;
      }
      if (candidates.length > 1) {
        unassigned[oldKey] = config;
        continue;
      }
    }

    const target = candidates[0].id;
    assign(target, config);
    viewsAssigned++;
    if (input.preferredDatasetSource === 'user' && active[target] == null) {
      active[target] = customChoice(tableView[target].activeConfigId);
    }
  }

  return {
    views: {
      tableView,
      active,
      unassigned,
      tableViewLegacy: views.tableView,
    },
    viewsAssigned,
  };
};
