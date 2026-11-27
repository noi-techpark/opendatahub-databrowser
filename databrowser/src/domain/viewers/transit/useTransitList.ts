// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { keepPreviousData, skipToken, useQuery } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import type { NavigationCallback } from '../../datasets/navigation/types';
import type { Pagination } from '../../datasets/pagination/types';
import type { SortState } from '../../datasets/ui/tableView/sort/types';
import type { TableQueryBinding } from '../../datasets/ui/tableView/tableQueryBinding';
import { useToolBoxStore } from '../../datasets/ui/toolBox/toolBoxStore';
import { ToolBoxSectionKey } from '../../datasets/ui/toolBox/types';
import { minSearchLength, transitGraphApi } from './api/transitGraphApi';
import type { Filter, ListQuery } from './api/types';
import { draftFilter, isApplied } from './operators';
import { displayOf, type Translate } from './present';
import { useDistributionId, useGraphVersion } from './useTransitGraph';
import { useTransitListUrl, type TransitListState } from './urlState';

// What a new view of the list starts from: the first page, unsorted
const firstPage: Partial<TransitListState> = {
  cursor: undefined,
  p: undefined,
};

export const useTransitList = (t: Translate) => {
  const url = useTransitListUrl();
  const state = url.state;
  const distribution = useDistributionId();
  const { graph, present, titleOf } = useGraphVersion(distribution);

  const type = computed(
    () =>
      present.value.find((x) => x.name === state.value.tab) ?? present.value[0]
  );

  // The service ignores the words of a search shorter than three
  // characters; one with none left would match everything
  const searchable = computed(() =>
    state.value.q.split(/\s+/).some((word) => word.length >= minSearchLength)
  );

  // While a search is on, a tab lists nothing rather than everything when
  // the search is too short or the type has no name fields to search
  const searchBlocked = computed(() => {
    if (state.value.q === '') return undefined;
    if (!searchable.value) return 'short';
    return type.value?.nameFields.length === 0 ? 'unnamed' : undefined;
  });

  const columnOf = (name: string | undefined) =>
    type.value?.columns.find((c) => c.name === name && c.filterable);

  // A filter or a sort of a column the tab cannot filter, from a link to
  // another tab, is left out rather than sent to fail
  const filters = computed(() =>
    state.value.f.filter((f) => columnOf(f.column) != null)
  );

  const sort = computed(() =>
    columnOf(state.value.sort.replace(/^-/, '')) == null
      ? undefined
      : state.value.sort
  );

  const applied = computed(() => filters.value.filter(isApplied));

  const listQuery = computed<ListQuery>(() => ({
    filters: applied.value,
    sort: sort.value,
    q: state.value.q || undefined,
    cursor: state.value.cursor || undefined,
    limit: state.value.size,
  }));

  const list = useQuery(() => {
    const current = type.value;
    const query = listQuery.value;
    return {
      queryKey: [
        'transit-graph',
        distribution.value,
        'list',
        current?.name,
        query,
      ],
      queryFn:
        current == null || searchBlocked.value != null
          ? skipToken
          : () => transitGraphApi.list(distribution.value, current.name, query),
      placeholderData: keepPreviousData,
      retry: false,
    };
  });

  // The previous page stays while the next loads, never the rows of another
  // type under this type's columns
  const page = computed(() =>
    list.data.value?.type === type.value?.name ? list.data.value : undefined
  );

  const search = useQuery({
    queryKey: computed(() => [
      'transit-graph',
      distribution.value,
      'search',
      state.value.q,
    ]),
    // Only the counts per type are shown, so one hit per type is enough
    queryFn: () => transitGraphApi.search(distribution.value, state.value.q, 1),
    enabled: computed(() => searchable.value && graph.data.value != null),
    retry: false,
  });

  // A search just typed on a tab with no hits moves to the first tab with
  // hits. Only a counted zero moves: an estimate may hide hits, and a shared
  // link keeps the tab it names
  const searchTyped = ref(false);

  // A filter being written in the Filters panel, kept out of the address
  // until it is complete
  const draft = ref<Filter>();
  watch(
    () => type.value?.name,
    () => (draft.value = undefined)
  );
  watch(
    () => search.data.value,
    (result) => {
      const current = type.value?.name;
      if (!searchTyped.value || result == null || current == null) return;
      searchTyped.value = false;
      if (result.counts[current] !== 0 || result.estimated.includes(current)) {
        return;
      }
      const first = present.value.find((x) => result.counts[x.name] > 0);
      if (first != null) {
        url.set(
          { ...firstPage, tab: first.name, f: [], sort: undefined },
          { history: 'replace' }
        );
      }
    }
  );

  const update = (patch: Partial<TransitListState>) =>
    url.set({ ...firstPage, ...patch });

  const pagination = computed<Pagination>(() => ({
    pageCount: 0,
    pageSize: state.value.size,
    currentPage: state.value.p,
    totalItems: page.value?.matched,
    // The cursors of a page still loading would lead from the wrong page
    hasPrevious: !list.isPlaceholderData.value && page.value?.prev != null,
    hasNext: !list.isPlaceholderData.value && page.value?.next != null,
    hasPagination: true,
  }));

  // Keyset paging: a page is reached from its neighbour's cursor, and the
  // first page has none
  const navigation: NavigationCallback = {
    goToPage: (p) =>
      url.set({
        p,
        cursor:
          p > state.value.p
            ? page.value?.next
            : p <= 1
              ? undefined
              : page.value?.prev,
      }),
    changePageSize: (size) => update({ size }),
  };

  const headerSearch = computed({
    get: () => state.value.q || undefined,
    set: (q?: string) => {
      searchTyped.value =
        q?.split(/\s+/).some((word) => word.length >= minSearchLength) ?? false;
      update({ q: q ?? '' });
    },
  });

  const binding: TableQueryBinding = {
    sortFor: (path) => {
      return {
        canSort: computed(() => columnOf(path.value) != null),
        isCurrentSortAsc: computed(() => sort.value === path.value),
        isCurrentSortDesc: computed(() => sort.value === `-${path.value}`),
        setSort: (sortState: SortState) =>
          update({
            sort:
              sortState === 'none'
                ? undefined
                : `${sortState === 'desc' ? '-' : ''}${path.value}`,
          }),
      };
    },
    canFilter: (path) => computed(() => columnOf(path.value) != null),
    isFilterActive: (path) =>
      computed(() => applied.value.some((f) => f.column === path.value)),
    addFilter: (_title, path) => {
      const current = type.value;
      const column = columnOf(path);
      if (current == null || column == null) return;
      useToolBoxStore().setToolBoxSectionKey(ToolBoxSectionKey.FILTERS);
      draft.value = draftFilter(column, current);
    },
    removeFilter: (path) =>
      update({ f: filters.value.filter((f) => f.column !== path) }),
  };

  const chipValue = (f: Filter) => {
    const column = columnOf(f.column);
    return column?.type === 'enum'
      ? (displayOf(t, column, f.value) ?? f.value)
      : f.value;
  };

  const chips = computed(() => [
    ...(state.value.q === ''
      ? []
      : [
          { id: 'q', text: t('viewers.transit.chips.q', { q: state.value.q }) },
        ]),
    ...filters.value.flatMap((f, i) =>
      isApplied(f)
        ? [
            {
              id: `f${i}`,
              text: t('viewers.transit.chips.filter', {
                column: columnOf(f.column)?.title ?? f.column,
                operator: t(`viewers.transit.operators.${f.operator}`),
                value: chipValue(f),
              }).trim(),
            },
          ]
        : []
    ),
  ]);

  const clearChip = (id: string) =>
    id === 'q'
      ? update({ q: '' })
      : update({ f: filters.value.filter((_, i) => `f${i}` !== id) });

  return {
    url,
    state,
    graph,
    present,
    titleOf,
    type,
    list,
    page,
    search,
    searchBlocked,
    filters,
    draft,
    update,
    pagination,
    navigation,
    headerSearch,
    binding,
    chips,
    clearChip,
    activeFilters: computed(() => applied.value.length),
  };
};
