<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- By timeseries, level 1: every data type of every station type, loaded once
and searched here; opening one drills into its stations -->
<template>
  <div class="flex flex-col gap-3 border-b border-gray-250 px-4 py-3">
    <SearchField
      ref="searchField"
      :model-value="text"
      :label="t('timeseries.charts.add.typeSearch')"
      data-test="type-search"
      data-tour="type-search"
      @update:model-value="emit('search', $event)"
    />
    <BrowseFiltersBox
      :filters="filters"
      :sources="sources"
      @update="emit('filters', $event)"
    />
  </div>

  <QueryStatus
    v-if="isPending || error != null"
    :pending="isPending"
    :error="error"
    @retry="refetch"
  />
  <NoResultState
    v-else-if="found.length === 0"
    :message="noResultMessage"
    :filters="filters"
    :sources="sources"
    :searched="text != null"
    :station-list="false"
    @filters="emit('filters', $event)"
    @clear-search="emit('search', undefined)"
  >
    <OptionButton
      v-if="text"
      class="self-start"
      data-test="handoff-stations"
      @click="emit('handoff')"
    >
      {{ t('timeseries.charts.add.handoff.toStations', { q: text }) }}
    </OptionButton>
  </NoResultState>
  <template v-else>
    <p class="px-4 pt-2 text-sm text-gray-700" data-test="type-count">
      {{ t('timeseries.charts.add.types.count', found.length) }}
    </p>
    <ul>
      <DrillItem
        v-for="entry in found.slice(0, shown)"
        :key="entry.tname"
        :ref="(item) => items.remember(entry.tname, item)"
        data-test="type-item"
        data-tour="type-item"
        :data-tour-key="entry.tname"
        @open="emit('open', entry.tname)"
      >
        <span class="font-semibold break-words"
          >{{ entry.tname }}
          <span v-if="entry.unit" class="font-normal text-gray-700"
            >({{ entry.unit }})</span
          ></span
        >
        <span
          v-if="entry.description && entry.description !== entry.tname"
          class="text-sm break-words"
          >{{ entry.description }}</span
        >
        <span class="text-xs text-gray-700">{{
          t('timeseries.charts.add.types.stationTypes', entry.stypes.length)
        }}</span>
      </DrillItem>
    </ul>
    <LoadMore
      v-if="found.length > shown"
      :count="nextCount"
      :busy="false"
      @more="shown += STEP"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { FocusableView } from './addSeriesSession';
import type { BrowseFilters } from './addSeriesUrlState';
import BrowseFiltersBox from './BrowseFiltersBox.vue';
import { chosenSources } from './browseQuery';
import { findDataTypes } from './dataTypes';
import DrillItem from './DrillItem.vue';
import LoadMore from './LoadMore.vue';
import NoResultState from './NoResultState.vue';
import OptionButton from './OptionButton.vue';
import QueryStatus from './QueryStatus.vue';
import { announceResult } from './resultStatus';
import SearchField from './SearchField.vue';
import type { SeriesSource } from './seriesSources';
import { useDataTypeEntries } from './useAddSeriesQueries';
import { useDrillItems } from './useDrillItems';

const props = withDefaults(
  defineProps<{
    text?: string;
    filters: BrowseFilters;
    sources: readonly SeriesSource[];
  }>(),
  { text: undefined }
);

const emit = defineEmits<{
  search: [text: string | undefined];
  filters: [BrowseFilters];
  open: [tname: string];
  handoff: [];
}>();

const { t } = useI18n();

// The list is long but read in the browser: it grows in steps, not pages
const STEP = 100;
const shown = ref(STEP);

const { entries, isPending, error, refetch } = useDataTypeEntries();

// The station types the filters leave: the chosen one, or those of the
// chosen datasets
const stypes = computed(() => {
  const chosen = chosenSources(props.filters, props.sources);
  if (chosen.length > 0) return new Set(chosen.map((s) => s.stype));
  return props.filters.stype == null
    ? undefined
    : new Set([props.filters.stype]);
});

const found = computed(() =>
  findDataTypes(entries.value, props.text, stypes.value)
);

const nextCount = computed(() =>
  Math.min(STEP, found.value.length - shown.value)
);

// A new search or filter starts the list over
watch(
  [
    () => props.text,
    () => props.filters.stype,
    () => props.filters.catalogDatasets.join(','),
  ],
  () => {
    shown.value = STEP;
  }
);

const noResultMessage = computed(() =>
  props.text == null
    ? t('timeseries.charts.add.noResult.typesFiltered')
    : t('timeseries.charts.add.noResult.types', { q: props.text })
);

const statusText = computed(() => {
  if (isPending.value) return t('timeseries.charts.add.loading');
  if (error.value != null) return '';
  return found.value.length === 0
    ? noResultMessage.value
    : t('timeseries.charts.add.types.count', found.value.length);
});
announceResult(statusText);

const items = useDrillItems();
const searchField = useTemplateRef<{ focus: () => void }>('searchField');

// An entry beyond the steps shown is shown first, so the focus can reach it
defineExpose<FocusableView>({
  focusEntry: async (key, options) => {
    const at = found.value.findIndex((e) => e.tname === key);
    if (at >= shown.value) shown.value = Math.ceil((at + 1) / STEP) * STEP;
    const reached = key != null && (await items.focus(key, options));
    if (!reached) searchField.value?.focus();
  },
});
</script>
