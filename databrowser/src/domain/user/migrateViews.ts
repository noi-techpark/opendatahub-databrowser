// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computeAccessLocation } from '../catalog/accessLocation';
import { CatalogDatasetSummary } from '../catalog/types';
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
  catalogDatasets: CatalogDatasetSummary[];
  // MetaData id -> its record, absent when MetaData no longer lists it
  metaData: Record<string, LegacyMetaData | undefined>;
  // MetaData id -> catalog collection id, resolved through the collection aliases
  collectionOfAlias: Record<string, string | undefined>;
}

const candidatesForPath = (
  catalogDatasets: CatalogDatasetSummary[],
  pathSegments: string[],
  fixedQueryAllowed: (query: Record<string, string | string[]>) => boolean
) =>
  catalogDatasets.filter((catalogDataset) => {
    const access = computeAccessLocation(catalogDataset.accessURL);
    return (
      access.pathSegments.join('/') === pathSegments.join('/') &&
      fixedQueryAllowed(access.query)
    );
  });

/**
 * Re-key the old column sets to catalog datasets.
 *
 * - A MetaData id resolves through the collection alias to a collection, then to its
 *   dataset with the MetaData record's path whose fixed query is part of
 *   the record's filter.
 * - A path key resolves to the dataset with that path and no fixed query.
 * - Several old keys on one dataset are concatenated, the first key's
 *   active column set stays active.
 * - Keys with several candidates, and MetaData ids with none, move to
 *   `unassigned`. A path key that no dataset has stays as it is: it
 *   still keys the legacy path routes the catalog does not know.
 */
export const migrateViews = (
  input: MigrationInput
): { views: UserSettingsViews; viewsAssigned: number } => {
  const { views, catalogDatasets } = input;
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
    let candidates: CatalogDatasetSummary[] | undefined;

    if (isMetaDataId(oldKey)) {
      const record = input.metaData[oldKey];
      const collectionId = input.collectionOfAlias[oldKey];
      candidates =
        record == null || collectionId == null
          ? []
          : candidatesForPath(
              catalogDatasets.filter((d) => d.collectionId === collectionId),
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
        catalogDatasets,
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
