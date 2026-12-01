<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Nothing matched: says so, offers to remove each filter that is set, to
include inactive stations, and to clear the search; the slot may add a way
over to the other tab -->
<template>
  <div class="flex flex-col gap-3 px-4 py-5" data-test="no-result">
    <h3 class="text-lg font-semibold">{{ message }}</h3>
    <p v-if="chips.length > 0 || canShowInactive" class="text-sm text-gray-700">
      {{ t('timeseries.charts.add.noResult.hint') }}
    </p>
    <ul class="flex flex-col items-start gap-1.5">
      <li v-for="chip in chips" :key="chip.id">
        <OptionButton @click="emit('filters', chip.without)">
          {{
            t('timeseries.charts.add.noResult.remove', { filter: chip.label })
          }}
        </OptionButton>
      </li>
      <li v-if="canShowInactive">
        <OptionButton
          data-test="no-result-inactive"
          @click="emit('filters', { ...filters, showInactive: true })"
        >
          {{ t('timeseries.charts.add.noResult.showInactive') }}
        </OptionButton>
      </li>
      <li v-if="searched">
        <OptionButton @click="emit('clearSearch')">
          {{ t('timeseries.charts.add.noResult.clearSearch') }}
        </OptionButton>
      </li>
    </ul>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import type { BrowseFilters } from './addSeriesUrlState';
import OptionButton from './OptionButton.vue';
import type { SeriesSource } from './seriesSources';
import { useFilterChips } from './useFilterChips';

const props = withDefaults(
  defineProps<{
    message: string;
    filters: BrowseFilters;
    sources: readonly SeriesSource[];
    searched?: boolean;
    // Whether the list hides inactive stations at all
    stationList?: boolean;
  }>(),
  { searched: false, stationList: true }
);

const emit = defineEmits<{ filters: [BrowseFilters]; clearSearch: [] }>();

const { t } = useI18n();

const chips = useFilterChips(toRef(props, 'filters'), toRef(props, 'sources'));

const canShowInactive = computed(
  () => props.stationList && !props.filters.showInactive
);
</script>
