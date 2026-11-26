<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <ul
    v-if="chips.length > 0"
    class="flex flex-wrap gap-2 px-4 py-2"
    data-test="series-filter-chips"
  >
    <li
      v-for="chip in chips"
      :key="chip.id"
      class="flex max-w-full items-center gap-1 rounded-sm bg-gray-100 py-1 pr-1 pl-3 text-xs"
      data-test="series-filter-chip"
    >
      <span class="truncate" :title="chip.text">{{ chip.text }}</span>
      <button
        type="button"
        class="rounded-sm p-0.5 hover:bg-gray-250"
        :aria-label="
          t('viewers.timeseries.filters.remove', { filter: chip.text })
        "
        @click="emit('update', chip.clear)"
      >
        <IconClose class="size-4" />
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import IconClose from '@/components/svg/IconClose.vue';
import { SeriesListState } from '../urlState';

const props = defineProps<{ state: SeriesListState }>();

const emit = defineEmits<{ update: [Partial<SeriesListState>] }>();

const { t } = useI18n();

interface Chip {
  id: string;
  text: string;
  clear: Partial<SeriesListState>;
}

const chips = computed<Chip[]>(() => {
  const s = props.state;
  const chip = (id: string, value: string, clear: Partial<SeriesListState>) =>
    ({
      id,
      text: t(`viewers.timeseries.filters.chip.${id}`, { value }),
      clear,
    }) satisfies Chip;
  return [
    s.q == null ? undefined : chip('q', s.q, { q: undefined }),
    s.types.length === 0
      ? undefined
      : chip('type', s.types.join(', '), { types: [] }),
    s.stations.length === 0
      ? undefined
      : chip('stations', s.stations.join(', '), { stations: [] }),
    s.periods.length === 0
      ? undefined
      : chip('period', s.periods.join(', '), { periods: [] }),
    s.active == null
      ? undefined
      : chip(
          'active',
          s.active
            ? t('viewers.timeseries.series.active')
            : t('viewers.timeseries.series.inactive'),
          { active: undefined }
        ),
    s.forecast == null
      ? undefined
      : chip(
          'forecast',
          s.forecast
            ? t('viewers.timeseries.filters.forecastOnly')
            : t('viewers.timeseries.filters.forecastNone'),
          { forecast: undefined }
        ),
    s.where == null ? undefined : chip('where', s.where, { where: undefined }),
  ].filter((c): c is Chip => c != null);
});
</script>
