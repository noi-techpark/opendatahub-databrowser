// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  useDebounceFn,
  useManualRefHistory,
  watchDebounced,
} from '@vueuse/core';
import { storeToRefs } from 'pinia';
import * as R from 'ramda';
import { computed, inject, InjectionKey, provide, ref } from 'vue';
import { randomId } from '../../../../../../components/utils/random';
import { useCatalogContextStore } from '../../../../../catalog/catalogContextStore';
import { pickLocalized } from '../../../../../catalog/localized';
import { useUserSettings } from '../../../../../user/userSettings';
import {
  customChoice,
  customConfigId,
  findCustomConfig,
  withChoice,
} from '../../../../../user/viewSettings';
import { useDatasetBaseInfoStore } from '../../../../config/store/datasetBaseInfoStore';
import { PropertyConfig } from '../../../../config/types';
import { useToolBoxStore } from '../../../toolBox/toolBoxStore';

type ColumnConfigurationReturnType = ReturnType<typeof useColumnConfiguration>;

export const useColumnConfiguration = () => {
  const initialColumns = ref<PropertyConfig[]>([]);
  const columns = ref<PropertyConfig[]>([]);

  const isColumnConfigChanged = computed(
    () => !R.equals(initialColumns.value, columns.value)
  );

  // Set up manual history tracking for columns to enable undo/redo functionality
  const { clear, commit, undo, redo, canUndo, canRedo } = useManualRefHistory(
    columns,
    { clone: true }
  );
  const debouncedCommit = useDebounceFn(() => commit(), 500);

  // The view settings are saved per dataset, or per path for a legacy
  // route without one
  const {
    source,
    baseViews,
    viewSettingsKey: datasetId,
    viewChoice,
    baseFingerprint,
  } = storeToRefs(useDatasetBaseInfoStore());

  const { catalogDataset } = storeToRefs(useCatalogContextStore());
  const datasetName = computed(
    () =>
      pickLocalized(catalogDataset.value?.detail, 'en')?.title ??
      datasetId.value
  );

  // Watch for changes in datasetId, source, or deprecated setting to update columns
  watchDebounced(
    [datasetId, source, () => useToolBoxStore().settings.showDeprecated],
    () => {
      columns.value =
        baseViews.value?.table?.elements.map((column) => ({
          ...column,
          hidden: column.hidden ?? false,
        })) ?? [];

      // Filter out deprecated columns if the setting is disabled
      if (!useToolBoxStore().settings.showDeprecated) {
        columns.value = columns.value.filter((column) => {
          const deprecated = column.deprecationInfo?.length ?? 0 > 0;
          return !deprecated;
        });
      }

      initialColumns.value = R.clone(columns.value);
      commit();
      clear();
    },
    { immediate: true, debounce: 300 }
  );

  const isSaveSuccess = ref(false);

  const applyChangesWithoutCheckpoint = () => {
    baseViews.value = R.assocPath(
      ['table', 'elements'],
      columns.value,
      baseViews.value ?? {}
    );

    isSaveSuccess.value = false;
  };

  const applyChangesWithCheckpoint = () => {
    debouncedCommit();
    applyChangesWithoutCheckpoint();
  };

  const { getUserSetting, updateUserSetting } = useUserSettings();

  /**
   * Saves the current column configuration for the active dataset to user
   * settings and makes it the active view.
   *
   * The column set that is active is updated, otherwise a new one is created.
   * Either way it records the base view it was made from, so that a change of
   * the authored view can be flagged later. The save bypasses the settings
   * guards, the unsaved changes are the ones being saved.
   */
  const saveChanges = async () => {
    const key = datasetId.value;
    if (key == null) {
      console.error('No dataset key available, cannot save column config');
      return;
    }

    const views = getUserSetting('views');
    const present = views.tableView[key];

    const activeId = customConfigId(viewChoice.value);
    const existing =
      activeId == null ? undefined : findCustomConfig(views, key, activeId);
    const configId = existing?.id ?? randomId();

    const config = {
      id: configId,
      name: existing?.name ?? `${datasetName.value} (custom)`,
      elements: columns.value,
      baseKey: baseFingerprint.value?.baseKey,
      baseHash: baseFingerprint.value?.baseHash,
    };

    const configs =
      existing == null
        ? [...(present?.configs ?? []), config]
        : present.configs.map((cfg) => (cfg.id === configId ? config : cfg));

    await updateUserSetting(
      'views',
      withChoice(
        {
          ...views,
          tableView: {
            ...views.tableView,
            [key]: { activeConfigId: configId, configs },
          },
        },
        key,
        customChoice(configId)
      ),
      { skipGuards: true }
    );

    // Clear undo / redo history after saving
    clear();

    initialColumns.value = columns.value;

    isSaveSuccess.value = true;
  };

  /**
   * Discards any changes made to the table column configuration and reverts to the initial state.
   */
  const discardChanges = () => {
    if (datasetId.value == null) {
      console.error('No dataset key available, cannot discard column config');
      return;
    }

    columns.value = R.clone(initialColumns.value);

    // Reset baseViews to initial columns
    baseViews.value = R.assocPath(
      ['table', 'elements'],
      columns.value,
      baseViews.value ?? {}
    );

    commit();
    clear();

    isSaveSuccess.value = true;
  };

  /**
   * Deletes the active custom column set and goes back to the authored view.
   * The entry of the dataset is removed when no column set remains.
   */
  const deleteActiveConfiguration = async () => {
    const key = datasetId.value;
    if (key == null) {
      console.error('No dataset key available, cannot delete column config');
      return;
    }

    const views = getUserSetting('views');
    const activeId = customConfigId(viewChoice.value);
    const remaining = (views.tableView[key]?.configs ?? []).filter(
      (cfg) => cfg.id !== activeId
    );

    const tableView = { ...views.tableView };
    if (remaining.length === 0) {
      delete tableView[key];
    } else {
      tableView[key] = { activeConfigId: remaining[0].id, configs: remaining };
    }

    await updateUserSetting(
      'views',
      withChoice({ ...views, tableView }, key, 'authored'),
      { skipGuards: true }
    );
  };

  const defaultConfigName = 'no name';
  const activeConfigName = computed<string>(() => {
    if (datasetId.value == null) {
      return defaultConfigName;
    }

    const views = getUserSetting('views');
    const activeId = customConfigId(viewChoice.value);
    return (
      (activeId == null
        ? undefined
        : findCustomConfig(views, datasetId.value, activeId)?.name) ??
      defaultConfigName
    );
  });

  const undoLastChange = () => {
    undo();
    applyChangesWithoutCheckpoint();
  };

  const redoLastChange = () => {
    redo();
    applyChangesWithoutCheckpoint();
  };

  return {
    columns,
    isColumnConfigChanged,
    datasetId,
    datasetName,
    isSaveSuccess,
    activeConfigName,
    applyChangesWithCheckpoint,
    saveChanges,
    discardChanges,
    deleteActiveConfiguration,
    canUndoLastChange: canUndo,
    canRedoLastChange: canRedo,
    undoLastChange,
    redoLastChange,
  };
};

export const columnConfigurationInjectKey =
  Symbol() as InjectionKey<ColumnConfigurationReturnType>;

export const provideColumnConfiguration = (): Pick<
  ColumnConfigurationReturnType,
  'isColumnConfigChanged' | 'isSaveSuccess' | 'discardChanges' | 'saveChanges'
> => {
  const columnConfiguration = useColumnConfiguration();

  provide(columnConfigurationInjectKey, columnConfiguration);

  return columnConfiguration;
};

export const injectColumnConfiguration = (): ColumnConfigurationReturnType => {
  const columnConfiguration = inject(columnConfigurationInjectKey);

  if (!columnConfiguration) {
    throw new Error(
      'useColumnConfiguration must be used within a provider of columnConfigurationInjectKey'
    );
  }

  return columnConfiguration;
};
