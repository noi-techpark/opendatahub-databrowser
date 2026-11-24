// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import * as R from 'ramda';
import { MaybeRef, computed, toValue } from 'vue';
import { TableViewColumnConfig } from '../../../user/types';
import {
  BaseFingerprint,
  hashTableElements,
  isBaseChanged,
} from '../../../user/viewSettings';
import { DatasetConfig, ViewKey } from '../types';

/**
 * Layer the active custom column set of the user over the resolved view. It
 * replaces the elements of the table view and nothing else, detail, edit and
 * create views stay as they are.
 */
export const useDatasetConfigWithUserSettings = (
  datasetConfig: MaybeRef<DatasetConfig | undefined>,
  viewKey: MaybeRef<ViewKey | undefined>,
  customConfig: MaybeRef<TableViewColumnConfig | undefined>,
  baseKey: MaybeRef<string | undefined>
) => {
  // Fingerprint of the table the custom column set sits on
  const baseFingerprint = computed<BaseFingerprint | undefined>(() => {
    const key = toValue(baseKey);
    const elements = toValue(datasetConfig)?.views?.table?.elements;
    return key == null || elements == null
      ? undefined
      : { baseKey: key, baseHash: hashTableElements(elements) };
  });

  const userViewBaseChanged = computed(() => {
    const custom = toValue(customConfig);
    return (
      custom != null &&
      baseFingerprint.value != null &&
      isBaseChanged(custom, baseFingerprint.value)
    );
  });

  const datasetConfigWithUserSettings = computed<DatasetConfig | undefined>(
    () => {
      const datasetConfigValue = toValue(datasetConfig);
      const customValue = toValue(customConfig);

      if (
        customValue == null ||
        datasetConfigValue == null ||
        toValue(viewKey) !== 'table' ||
        datasetConfigValue.views?.table == null
      ) {
        return datasetConfigValue;
      }

      const enhanced = R.assocPath(
        ['views', 'table', 'elements'],
        customValue.elements,
        datasetConfigValue
      );
      enhanced.source = 'user';
      return enhanced;
    }
  );

  return {
    datasetConfigWithUserSettings,
    baseFingerprint,
    userViewBaseChanged,
  };
};
