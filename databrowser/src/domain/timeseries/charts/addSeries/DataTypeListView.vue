<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- By timeseries, level 1: every data type of every station type, loaded once
and searched here; opening one drills into its stations -->
<template>
  <div class="flex flex-col gap-3 border-b border-gray-250 px-4 py-3">
    <SearchField
      :model-value="text"
      :label="t('timeseries.charts.add.typeSearch')"
      data-test="type-search"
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
      <li v-for="entry in found.slice(0, shown)" :key="entry.tname">
        <button
          type="button"
          class="flex min-h-15 w-full items-center gap-2.5 border-b border-gray-250 px-4 py-2.5 text-left hover:bg-gray-50"
          data-test="type-item"
          @click="emit('open', entry.tname)"
        >
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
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
          </span>
          <ChevronRight class="size-3 shrink-0" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <LoadMore
      v-if="found.length > shown"
      :count="Math.min(STEP, found.length - shown)"
      :busy="false"
      @more="shown += STEP"
    />
  </template>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import type { BrowseFilters } from './addSeriesUrlState';
import BrowseFiltersBox from './BrowseFiltersBox.vue';
import { chosenSources } from './browseQuery';
import { findDataTypes } from './dataTypes';
import LoadMore from './LoadMore.vue';
import NoResultState from './NoResultState.vue';
import OptionButton from './OptionButton.vue';
import QueryStatus from './QueryStatus.vue';
import SearchField from './SearchField.vue';
import type { SeriesSource } from './seriesSources';
import { useDataTypeEntries } from './useAddSeriesQueries';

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

const { entries, isPending, error } = useDataTypeEntries();

// The station types the filters leave: the chosen one, or those of the
// chosen distributions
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

watch(found, () => {
  shown.value = STEP;
});

const noResultMessage = computed(() =>
  props.text == null
    ? t('timeseries.charts.add.noResult.typesFiltered')
    : t('timeseries.charts.add.noResult.types', { q: props.text })
);
</script>
