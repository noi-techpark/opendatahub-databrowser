// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios from 'axios';
import { withOdhBaseUrl } from '../../config/utils';
import {
  fetchCollection,
  loadCatalogDatasetSummaries,
} from '../catalog/catalogApi';
import { LegacyMetaData, isMetaDataId, migrateViews } from './migrateViews';
import { useUserSettings } from './userSettings';

const currentViewsVersion = 2;

interface MetaDataRecord {
  Id: string;
  PathParam?: string[];
  ApiFilter?: string[];
}

const fetchLegacyMetaData = async (
  ids: string[]
): Promise<Record<string, LegacyMetaData | undefined>> => {
  const response = await axios.get<
    { Items?: MetaDataRecord[] } | MetaDataRecord[]
  >(withOdhBaseUrl('/v1/MetaData?pagesize=1000'));
  const records = Array.isArray(response.data)
    ? response.data
    : (response.data.Items ?? []);

  return Object.fromEntries(
    records
      .filter((record) => ids.includes(record.Id))
      .map((record) => [
        record.Id,
        {
          pathSegments: record.PathParam ?? [],
          apiFilter: Object.fromEntries(
            (record.ApiFilter ?? []).map((pair) => {
              const [key, ...value] = pair.split('=');
              return [key, value.join('=')];
            })
          ),
        },
      ])
  );
};

const fetchCollectionOfAliases = async (
  ids: string[]
): Promise<Record<string, string | undefined>> =>
  Object.fromEntries(
    await Promise.all(
      ids.map(async (id) => {
        try {
          return [id, (await fetchCollection(id)).id] as const;
        } catch {
          return [id, undefined] as const;
        }
      })
    )
  );

/**
 * Re-key the saved column sets from MetaData ids and API paths to catalog
 * datasets. It runs once per browser while `/v1/MetaData` still answers.
 * If the catalog or MetaData cannot be reached nothing is written, the next
 * visit tries again.
 */
export const runViewMigration = async (): Promise<void> => {
  const { getUserSettings, updateUserSetting } = useUserSettings();
  const settings = getUserSettings();

  if (settings.viewsVersion >= currentViewsVersion) {
    return;
  }

  try {
    const metaDataIds = Object.keys(settings.views.tableView).filter(
      isMetaDataId
    );

    const [catalogDatasets, metaData, collectionOfAlias] = await Promise.all([
      loadCatalogDatasetSummaries(),
      metaDataIds.length > 0 ? fetchLegacyMetaData(metaDataIds) : {},
      metaDataIds.length > 0 ? fetchCollectionOfAliases(metaDataIds) : {},
    ]);

    const { views } = migrateViews({
      views: settings.views,
      preferredDatasetSource: settings.preferredDatasetSource,
      catalogDatasets,
      metaData,
      collectionOfAlias,
    });

    await updateUserSetting('views', views, { skipGuards: true });
    await updateUserSetting('preferredDatasetSource', undefined, {
      skipGuards: true,
    });
    await updateUserSetting('viewsVersion', currentViewsVersion, {
      skipGuards: true,
    });
  } catch (err) {
    console.warn('Saved view settings could not be migrated yet', err);
  }
};
