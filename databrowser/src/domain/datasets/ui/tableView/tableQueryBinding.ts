// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inject, provide, type InjectionKey, type Ref } from 'vue';
import { useTableFilterStore } from './filter/tableFilterStore';
import type { SortState } from './sort/types';
import { useTableSortForPropertyPath } from './sort/useTableSort';

/**
 * Sort and filter of a table as its column headers drive them. A body that
 * owns its query provides one; the configured tables keep theirs in the
 * dataset stores.
 */
export interface TableQueryBinding {
  sortFor(path: Ref<string | undefined>): {
    canSort: Ref<boolean>;
    isCurrentSortAsc: Ref<boolean>;
    isCurrentSortDesc: Ref<boolean>;
    setSort(state: SortState): void;
  };
  canFilter(path: Ref<string | undefined>): Ref<boolean>;
  isFilterActive(path: Ref<string | undefined>): Ref<boolean>;
  addFilter(title: string, path: string | undefined): void;
  removeFilter(path: string | undefined): void;
}

const key: InjectionKey<TableQueryBinding> = Symbol('tableQueryBinding');

export const provideTableQueryBinding = (binding: TableQueryBinding) =>
  provide(key, binding);

const storeBinding = (): TableQueryBinding => {
  const filters = useTableFilterStore();
  return {
    sortFor: useTableSortForPropertyPath,
    canFilter: filters.canFilter,
    isFilterActive: filters.isFilterActive,
    addFilter: filters.addFilter,
    removeFilter: filters.removeFilterByPropertyPath,
  };
};

export const useTableQueryBinding = () => inject(key, null) ?? storeBinding();
