// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, WritableComputedRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { decodeSeriesTable, encodeSeriesTable } from '../urlState';

// The selection and the expanded series of a series table, in the address.
// Other keys of the address and its hash stay as they are
export const useSeriesTableUrl = (): {
  selected: WritableComputedRef<string[]>;
  expanded: WritableComputedRef<string[]>;
} => {
  const route = useRoute();
  const router = useRouter();
  const state = computed(() => decodeSeriesTable(route.query));

  const write = (patch: Partial<ReturnType<typeof decodeSeriesTable>>) => {
    const query = { ...route.query };
    delete query.sel;
    delete query.ex;
    router.replace({
      query: { ...query, ...encodeSeriesTable({ ...state.value, ...patch }) },
      hash: route.hash,
    });
  };

  return {
    selected: computed({
      get: () => state.value.selected,
      set: (selected) => write({ selected }),
    }),
    expanded: computed({
      get: () => state.value.expanded,
      set: (expanded) => write({ expanded }),
    }),
  };
};
