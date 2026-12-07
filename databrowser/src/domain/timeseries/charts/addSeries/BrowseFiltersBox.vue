<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The optional filters behind a disclosure: station type, datasets,
fresh only and not active stations, with a chip to remove each one set -->
<template>
  <div class="flex flex-col gap-2" data-test="browse-filters">
    <button
      type="button"
      class="flex items-center gap-1.5 self-start py-0.5 text-sm font-semibold"
      :aria-expanded="open"
      :aria-controls="boxId"
      data-test="filters-toggle"
      @click="open = !open"
    >
      <ChevronRight
        class="size-2.5 transition-transform"
        :class="{ 'rotate-90': open }"
        aria-hidden="true"
      />
      {{ t('timeseries.charts.add.filters.toggle') }}
      <span
        v-if="chips.length > 0"
        class="rounded-full bg-green-500 px-2 text-xs text-white"
        >{{ chips.length
        }}<span class="sr-only">
          {{
            t('timeseries.charts.add.filters.active', { count: chips.length })
          }}</span
        ></span
      >
    </button>
    <div v-show="open" :id="boxId" class="grid gap-3 text-sm">
      <label class="flex flex-col gap-1">
        <span class="font-semibold text-gray-700">{{
          t('timeseries.charts.add.filters.stationType')
        }}</span>
        <SelectCustom
          :model-value="filters.stype ?? ''"
          :options="stationTypeOptions"
          :show-search-when-at-least-count-options="7"
          data-test="stype-filter"
          @update:model-value="setStype(String($event))"
        />
      </label>
      <CatalogDatasetFilter
        :sources="catalogDatasetOptions"
        :chosen="filters.catalogDatasets"
        @update="emit('update', { ...filters, catalogDatasets: $event })"
      />
      <CheckboxCustom
        :model-value="filters.freshOnly"
        :label="t('timeseries.charts.add.filters.freshOnlyInside')"
        data-test="fresh-filter"
        @update:model-value="emit('update', { ...filters, freshOnly: $event })"
      />
      <CheckboxCustom
        :model-value="filters.showInactive"
        :label="t('timeseries.charts.add.filters.showInactive')"
        data-test="inactive-filter"
        @update:model-value="
          emit('update', { ...filters, showInactive: $event })
        "
      />
    </div>
    <ul v-if="chips.length > 0" class="flex flex-wrap gap-1.5">
      <li
        v-for="chip in chips"
        :key="chip.id"
        class="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-hint-info-secondary py-0.5 pr-1 pl-2.5 text-xs"
        data-test="filter-chip"
      >
        {{ chip.label }}
        <button
          type="button"
          class="flex size-5 items-center justify-center rounded-full hover:bg-white"
          :aria-label="
            t('timeseries.charts.add.filters.removeChip', {
              filter: chip.label,
            })
          "
          @click="emit('update', chip.without)"
        >
          <IconClose class="size-4" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, toRef, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import IconClose from '@/components/svg/IconClose.vue';
import type { BrowseFilters } from './addSeriesUrlState';
import CatalogDatasetFilter from './CatalogDatasetFilter.vue';
import { stationTypesOf, type SeriesSource } from './seriesSources';
import { useFilterChips } from './useFilterChips';

const props = defineProps<{
  filters: BrowseFilters;
  sources: readonly SeriesSource[];
}>();

const emit = defineEmits<{ update: [filters: BrowseFilters] }>();

const { t } = useI18n();

const boxId = useId();
const open = ref(false);

const chips = useFilterChips(toRef(props, 'filters'), toRef(props, 'sources'));

const stationTypeOptions = computed(() => [
  { value: '', label: t('timeseries.charts.add.filters.anyStationType') },
  ...stationTypesOf(props.sources).map((stype) => ({
    value: stype,
    label: stype,
  })),
]);

// With a station type, only its datasets are offered
const catalogDatasetOptions = computed(() =>
  props.filters.stype == null
    ? props.sources
    : props.sources.filter((s) => s.stype === props.filters.stype)
);

// A dataset of another station type would contradict the new one
const setStype = (value: string) => {
  const stype = value === '' ? undefined : value;
  emit('update', {
    ...props.filters,
    stype,
    catalogDatasets: props.filters.catalogDatasets.filter(
      (id) =>
        stype == null || props.sources.find((s) => s.id === id)?.stype === stype
    ),
  });
};
</script>
