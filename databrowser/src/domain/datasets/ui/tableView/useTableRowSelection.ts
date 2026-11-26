// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Ref, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { RecordId } from '../../types';
import { RecordLocation } from './types';

export const useTableRowSelection = (
  rows: Ref<unknown[]>,
  recordLocation: Ref<RecordLocation | undefined>
) => {
  // Handle row selection
  const selectedRowIndex = ref<number | undefined>();
  const rowClicked = (index: number) => (selectedRowIndex.value = index);

  const router = useRouter();
  const rowDblClicked = (recordId: RecordId) => {
    if (recordId != null && recordLocation.value != null) {
      router.push(recordLocation.value(recordId));
    }
  };

  // Watch changes in rows array and reset selectedRowIndex
  watch(
    () => rows.value,
    () => (selectedRowIndex.value = undefined)
  );

  return { selectedRowIndex, rowClicked, rowDblClicked };
};
