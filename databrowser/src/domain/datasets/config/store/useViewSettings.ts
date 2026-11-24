// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { MaybeRef, computed, toValue } from 'vue';
import { ViewChoice } from '../../../user/types';
import { useUserSettings } from '../../../user/userSettings';
import {
  activeChoice,
  customConfigId,
  findCustomConfig,
  generatedBaseKey,
  withChoice,
} from '../../../user/viewSettings';
import { BaseChoice } from '../load/datasetConfigResolver';

/**
 * The view choice of the user for one key: a catalog distribution id, or the
 * path of a legacy route that no distribution matches.
 */
export const useViewSettings = (key: MaybeRef<string | undefined>) => {
  const { getUserSettingRef, updateUserSetting } = useUserSettings();
  const views = getUserSettingRef('views');

  const choice = computed(() => activeChoice(views.value, toValue(key)));

  const customConfigs = computed(() => {
    const keyValue = toValue(key);
    return keyValue == null
      ? []
      : (views.value.tableView[keyValue]?.configs ?? []);
  });

  const activeCustomConfig = computed(() => {
    const keyValue = toValue(key);
    const configId = customConfigId(choice.value);
    return keyValue == null || configId == null
      ? undefined
      : findCustomConfig(views.value, keyValue, configId);
  });

  // A column set made from the generated view needs that view as its base
  const baseChoice = computed<BaseChoice>(() =>
    choice.value === 'generated' ||
    activeCustomConfig.value?.baseKey === generatedBaseKey
      ? 'generated'
      : 'authored'
  );

  const setChoice = async (next: ViewChoice) => {
    const keyValue = toValue(key);
    if (keyValue == null) {
      return false;
    }
    return updateUserSetting('views', withChoice(views.value, keyValue, next));
  };

  return { choice, customConfigs, activeCustomConfig, baseChoice, setChoice };
};
