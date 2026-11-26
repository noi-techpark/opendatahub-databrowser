// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { NavigationCallback } from '../../../datasets/navigation/types';
import { Pagination } from '../../../datasets/pagination/types';
import { useEventRefreshTable } from '../../../datasets/ui/tableView/useTableRefresh';
import {
  andWhere,
  LatestQuery,
  latestUrl,
} from '../../../timeseries/timeseriesApi';
import { useLatestRows } from '../../../timeseries/useTimeseries';
import {
  decodeSeriesList,
  encodeSeriesList,
  SeriesListState,
  seriesListKeys,
} from '../urlState';

// The request of a page of the series list. The distribution's own filter
// and the legacy `where` of the address are and-ed with the series filters
export const seriesListQuery = (
  stype: string,
  fixedWhere: string | undefined,
  state: SeriesListState
): LatestQuery => ({
  stype,
  filters: {
    types: state.types,
    stations: state.stations,
    periods: state.periods,
    q: state.q,
    active: state.active,
    forecast: state.forecast,
  },
  where: andWhere(fixedWhere, state.where),
  offset: state.offset,
  limit: state.limit,
});

export const activeFilterCount = (state: SeriesListState): number =>
  [
    state.where,
    state.q,
    state.types.length > 0 || undefined,
    state.stations.length > 0 || undefined,
    state.periods.length > 0 || undefined,
    state.active,
    state.forecast,
  ].filter((value) => value != null).length;

const textOf = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value.join(',') : value;

export const useSeriesList = () => {
  const route = useRoute();
  const router = useRouter();
  const { distribution, target } = storeToRefs(useCatalogContextStore());

  const state = computed(() => decodeSeriesList(route.query));

  // A filter change starts again at the first page
  const update = (patch: Partial<SeriesListState>) => {
    const filtered = Object.keys(patch).some(
      (key) => !['offset', 'limit', 'selected', 'expanded'].includes(key)
    );
    const next = {
      ...state.value,
      ...(filtered ? { offset: 0 } : {}),
      ...patch,
    };
    const others = Object.fromEntries(
      Object.entries(route.query).filter(
        ([key]) => !(seriesListKeys as readonly string[]).includes(key)
      )
    );
    // Ticks and open leaves are not a step back in history
    const choiceOnly = Object.keys(patch).every(
      (key) => key === 'selected' || key === 'expanded'
    );
    return (choiceOnly ? router.replace : router.push)({
      query: { ...others, ...encodeSeriesList(next) },
      hash: route.hash,
    });
  };

  const stype = computed(() => distribution.value?.standard.entity);

  const query = computed(() =>
    stype.value == null
      ? undefined
      : seriesListQuery(
          stype.value,
          textOf(target.value?.query.where),
          state.value
        )
  );

  const { data, error, isFetching, isPending, refetch } = useLatestRows(query);

  // The header's Refresh reads the values again
  useEventRefreshTable.on(() => refetch());

  // The API counts nothing: paging is by offset, with a next page as long as
  // a page comes back full
  const pagination = computed<Pagination>(() => {
    const { limit, offset } = state.value;
    const size = limit > 0 ? limit : Math.max(data.value?.rows.length ?? 0, 1);
    const currentPage = Math.floor(offset / size) + 1;
    const hasNext = data.value?.hasMore ?? false;
    return {
      pageSize: size,
      currentPage,
      pageCount: currentPage + (hasNext ? 1 : 0),
      hasPrevious: offset > 0,
      hasNext,
      hasPagination: true,
    };
  });

  const navigation: NavigationCallback = {
    goToPage: (page) =>
      update({ offset: Math.max(0, (page - 1) * pagination.value.pageSize) }),
    changePageSize: (limit) => update({ limit, offset: 0 }),
  };

  return {
    state,
    update,
    query,
    stype,
    rows: computed(() => data.value?.rows ?? []),
    error,
    isFetching,
    isPending,
    pagination,
    navigation,
    requestUrl: computed(() =>
      query.value == null ? undefined : latestUrl(query.value)
    ),
    exportUrl: computed(() =>
      query.value == null
        ? undefined
        : latestUrl({ ...query.value, offset: 0, limit: -1 })
    ),
    activeFilters: computed(() => activeFilterCount(state.value)),
  };
};
