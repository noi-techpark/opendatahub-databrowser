// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { MaybeRef, computed, toValue } from 'vue';
import {
  buildTargetFromArrayMapping,
  buildTargetFromObjectMapping,
} from '../../../config/mapping/utils';
import { DatasetDomain, ListElements } from '../../../config/types';
import { RecordId } from '../../../types';
import { computeRecordId } from '../../../utils';
import { RecordValues } from './types';

// The cells of each row, the row known by the id the body gives it
export const computeRecordRows = <T>(
  cols: ListElements[],
  data: readonly T[],
  recordIdOf: (row: T) => RecordId
) =>
  data.map<RecordValues>((row) => ({
    recordId: recordIdOf(row),
    data: row,
    values: cols.map<Record<string, unknown>>((col) =>
      col.objectMapping != null
        ? buildTargetFromObjectMapping(row, col.objectMapping, col.params)
        : buildTargetFromArrayMapping(row, col.arrayMapping, col.params)
    ),
  }));

export const computeTableRows = (
  datasetDomain: DatasetDomain | undefined,
  cols: ListElements[],
  data: unknown[]
) =>
  datasetDomain == null
    ? []
    : computeRecordRows(cols, data, (row) =>
        computeRecordId(datasetDomain, row)
      );

export const useTableRows = (
  datasetDomain: MaybeRef<DatasetDomain | undefined>,
  cols: MaybeRef<ListElements[]>,
  data: MaybeRef<unknown[]>
) =>
  computed(() =>
    computeTableRows(toValue(datasetDomain), toValue(cols), toValue(data))
  );
