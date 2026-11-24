// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { PropertyConfig } from '../datasets/config/types';
import {
  TableViewColumnConfig,
  UserSettingTableViewConfig,
  UserSettingsViews,
  ViewChoice,
} from './types';

// Base key of a column set made from the generated view
export const generatedBaseKey = 'generated';

/**
 * Fingerprint of a table's columns. It only has to tell "the same" from
 * "changed", it is not meant to be secure.
 */
export const hashTableElements = (elements: PropertyConfig[]): string => {
  const text = JSON.stringify(elements);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
};

export const customChoice = (configId: string): ViewChoice =>
  `custom:${configId}`;

export const customConfigId = (choice: ViewChoice): string | undefined =>
  choice.startsWith('custom:') ? choice.slice('custom:'.length) : undefined;

export const findCustomConfig = (
  views: UserSettingsViews,
  key: string,
  configId: string
): TableViewColumnConfig | undefined =>
  views.tableView[key]?.configs.find(({ id }) => id === configId);

/**
 * The view a user picked for a key. A custom choice whose column set is gone
 * counts as the authored view.
 */
export const activeChoice = (
  views: UserSettingsViews,
  key: string | undefined
): ViewChoice => {
  if (key == null) {
    return 'authored';
  }
  const choice = views.active[key] ?? 'authored';
  const configId = customConfigId(choice);
  if (configId != null && findCustomConfig(views, key, configId) == null) {
    return 'authored';
  }
  return choice;
};

export const withChoice = (
  views: UserSettingsViews,
  key: string,
  choice: ViewChoice
): UserSettingsViews => ({
  ...views,
  active: { ...views.active, [key]: choice },
});

export interface BaseFingerprint {
  baseKey: string;
  baseHash: string;
}

/**
 * A column set follows its owner's changes of the base, so it is never
 * rewritten silently. It is flagged when the base it was made from differs
 * from the current one. Column sets without a recorded base (migrated ones)
 * are never flagged.
 */
export const isBaseChanged = (
  config: Pick<TableViewColumnConfig, 'baseKey' | 'baseHash'>,
  current: BaseFingerprint
): boolean =>
  config.baseKey != null &&
  config.baseHash != null &&
  (config.baseKey !== current.baseKey || config.baseHash !== current.baseHash);

export const emptyViews = (): UserSettingsViews => ({
  tableView: {},
  active: {},
  unassigned: {},
});

export const mergeTableViews = (
  first: UserSettingTableViewConfig,
  second: UserSettingTableViewConfig
): UserSettingTableViewConfig => ({
  activeConfigId: first.activeConfigId,
  configs: [...first.configs, ...second.configs],
});
