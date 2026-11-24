// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { PropertyConfig } from '../datasets/config/types';

type ConfigId = string;

/**
 * Which view a user sees for a distribution: the authored view of the
 * registry, the view generated from the API schema, or one of the user's
 * own column sets.
 */
export type ViewChoice = 'authored' | 'generated' | `custom:${ConfigId}`;

export interface TableViewColumnConfig {
  id: ConfigId;
  name: string;
  elements: PropertyConfig[];
  // Registry key (or "generated") of the view this column set was made from
  baseKey?: string;
  // Hash of the base table's elements, to tell when the base changed
  baseHash?: string;
}

export interface UserSettingTableViewConfig {
  activeConfigId: ConfigId;
  configs: TableViewColumnConfig[];
}

// Settings of the views, keyed by catalog distribution id. Legacy path routes
// that no distribution matches use their path (`v1/Article`) as key.
export interface UserSettingsViews {
  tableView: Record<string, UserSettingTableViewConfig>;
  active: Record<string, ViewChoice>;
  // Column sets of old keys that no single distribution could be assigned to
  unassigned: Record<string, UserSettingTableViewConfig>;
  // Copy of the column sets as they were before the key migration
  tableViewLegacy?: Record<string, UserSettingTableViewConfig>;
}

export interface UserSettings {
  // 2 once the view settings are keyed by distribution
  viewsVersion: number;
  // Replaced by views.active, read once by the key migration
  preferredDatasetSource?: string;
  preferredDatasetLanguage: string;
  showEditHint: boolean;
  showHero: boolean;
  showToolbox: boolean;
  showMapViewNote: boolean;
  showSaveColumnConfigurationDialog: boolean;
  views: UserSettingsViews;
}

export type UserSettingsKeys = keyof UserSettings;

export type UserSettingsGuard = (
  next: UserSettings,
  previous: UserSettings
) => Promise<boolean>;
