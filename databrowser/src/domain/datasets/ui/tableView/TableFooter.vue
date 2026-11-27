<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex items-center justify-end bg-gray-50 py-2 text-xs">
    <span
      v-if="pagination.totalItems == null"
      class="mx-3 block font-semibold text-gray-950"
      data-test="dataset-table-range"
    >
      {{ number(firstRecord) }} - {{ number(lastRecord) }}
    </span>
    <span v-else class="mx-3 block font-semibold text-gray-950">
      {{ number(firstRecord) }} - {{ number(lastRecord) }}
      <span class="text-gray-500">
        {{
          totalEstimated
            ? t('datasets.listView.outOfAbout')
            : t('datasets.listView.outOf')
        }}&nbsp;</span
      >
      <span>{{ number(outOf) }}</span>
      <span class="hidden text-gray-500 md:inline"
        >&nbsp;{{ t('datasets.listView.areShown') }}</span
      >
    </span>
    <SelectCustom
      id="dataset-table-page-size"
      class="mr-2 w-16"
      :options="options"
      :model-value="pagination.pageSize.toString()"
      :show-value-as-label-fallback="true"
      :size="SelectSize.sm"
      @update:model-value="navigation.changePageSize(Number($event))"
    />
    <span class="mr-3 hidden md:inline">{{
      t('datasets.listView.perPage')
    }}</span>
    <span class="mr-3 block md:hidden">{{ t('datasets.listView.pp') }}</span>
    <template v-if="!jumpable">
      <ButtonCustom
        size="xs"
        variant="ghost"
        class="mr-2"
        :disabled="!pagination.hasPrevious"
        data-test="dataset-table-previous-page"
        @click="navigation.goToPage(pagination.currentPage - 1)"
      >
        {{ t('datasets.listView.previousPage') }}
      </ButtonCustom>
      <ButtonCustom
        size="xs"
        variant="ghost"
        class="mr-2"
        :disabled="!pagination.hasNext"
        data-test="dataset-table-next-page"
        @click="navigation.goToPage(pagination.currentPage + 1)"
      >
        {{ t('datasets.listView.nextPage') }}
      </ButtonCustom>
    </template>
    <Paginator
      v-else-if="pagination.hasPagination"
      id="dataset-table-paginator"
      :pagination="pagination"
      :navigation="navigation"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import Paginator from '@/components/paginator/Paginator.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize } from '@/components/select/types';
import { NavigationCallback } from '../../navigation/types';
import { Pagination } from '../../pagination/types';
import { pageSizeOptions } from './defaultValues';

const { t, locale } = useI18n();

const props = defineProps<{
  pagination: Pagination;
  navigation: NavigationCallback;
  // Records of the whole distribution, as the catalog counts them
  recordCount?: number;
  // Rows of this page in a keyset list, which reaches a page only from its
  // neighbour and so only steps back and forth, even when it counts
  rowsOnPage?: number;
  // The total is the source's estimate, not an exact count
  totalEstimated?: boolean;
  // Group digits in the app locale; the configured tables print them bare
  groupDigits?: boolean;
}>();

const number = (value: number) =>
  props.groupDigits ? value.toLocaleString(locale.value) : value;

// Any page can be asked for when the pages are counted, or when the source
// pages by number without a count (an infinite page count); otherwise the
// list only steps back and forth
const jumpable = computed(
  () =>
    props.rowsOnPage == null &&
    (props.pagination.totalItems != null ||
      props.pagination.pageCount === Infinity)
);

// The catalog's record count covers the whole distribution, the total only
// what matches the filters
const outOf = computed(() =>
  Math.max(props.pagination.totalItems ?? 0, props.recordCount ?? 0)
);

const firstRecord = computed(() => {
  const { currentPage, pageSize } = props.pagination;
  return (currentPage - 1) * pageSize + 1;
});

const lastRecord = computed(() => {
  if (props.rowsOnPage != null) {
    return firstRecord.value + props.rowsOnPage - 1;
  }
  const { currentPage, pageSize, totalItems = Infinity } = props.pagination;
  return Math.min(currentPage * pageSize, totalItems);
});

const options = computed(() => {
  const { hasPagination, totalItems } = props.pagination;
  if (hasPagination || totalItems == null) {
    return pageSizeOptions;
  }
  // Without pagination the only option is the number of records
  return [{ value: totalItems.toString(), label: totalItems.toString() }];
});
</script>
