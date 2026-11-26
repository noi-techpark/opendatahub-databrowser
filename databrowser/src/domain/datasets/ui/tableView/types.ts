// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { RouteLocationRaw } from 'vue-router';
import { Publisher } from '@/domain/cellComponents/components/cells/pushDataCell/types';
import { ListElements } from '../../config/types';

export type Column = ListElements & { firstPropertyPath: string | undefined };

export type RecordLocation = (recordId: string) => RouteLocationRaw;

/**
 * An action a table row offers after the fixed ones, leading to a location.
 * `recordLocation` is absent in a table whose rows open no record.
 */
export interface RowAction {
  labelKey: string;
  run(
    row: unknown,
    ctx: { recordLocation?: RecordLocation }
  ): Promise<RouteLocationRaw>;
}

export interface PushDialogPayload {
  id?: string;
  title?: string;
  publishers: Publisher[];
}

export interface SyncDialogPayload {
  id: string;
  title: string;
  type: string;
  syncUrl: string;
}

export interface RecordActionsData {
  _Meta?: {
    Id?: string;
    Type?: string;
    [key: string]: unknown;
  };
  PublishedOn?: string;
  Source?: string;
  [key: string]: unknown;
}
