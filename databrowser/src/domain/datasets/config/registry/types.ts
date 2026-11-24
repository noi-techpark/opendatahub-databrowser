// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { DatasetConfig } from '../types';

export interface ViewRegistry {
  // Standards the databrowser claims to present, every distribution of them
  // needs a view
  standards: string[];
  // Level 1: exact distribution id
  distributions: Record<string, DatasetConfig>;
  // Level 2: name/version/entity[/nature]
  keys: Record<string, DatasetConfig>;
  // Level 3: name/version/*/nature, authored explicitly
  wildcards: Record<string, DatasetConfig>;
}

export type ViewMatchLevel = 'distribution' | 'exact' | 'wildcard';

export interface ViewDistribution {
  id: string;
  standard: { name: string; version?: string; entity?: string };
  nature: string;
}

export type ViewResolution =
  | { level: ViewMatchLevel; key: string; config: DatasetConfig }
  | { level: 'none'; key: string; config?: undefined };
