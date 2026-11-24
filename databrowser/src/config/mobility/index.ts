// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { DatasetConfig } from '../../domain/datasets/config/types';
import { defaultMobilityTableQueryParameters } from '../../domain/datasets/ui/tableView/defaultValues';
import { eventOriginsConfig } from './eventOrigins/eventOrigins.config';
import { representationConfig } from './representation/representation.config';
import { stationTypesConfig } from './stationTypes/stationTypes.config';
import { stationTypesLatestConfig } from './stationTypesLatest/stationTypesLatest.config';

const withMobilityDefaults = (config: DatasetConfig): DatasetConfig => ({
  ...config,
  views: {
    ...config.views,
    table:
      config.views?.table == null
        ? undefined
        : {
            ...config.views?.table,
            defaultQueryParams: defaultMobilityTableQueryParameters,
          },
  },
});

export const mobilityConfigs = {
  eventOrigins: withMobilityDefaults(eventOriginsConfig),
  representation: withMobilityDefaults(representationConfig),
  stationTypes: withMobilityDefaults(stationTypesConfig),
  stationTypesLatest: withMobilityDefaults(stationTypesLatestConfig),
};

export const mobilityEmbeddedDatasetConfigs = Object.values(mobilityConfigs);
