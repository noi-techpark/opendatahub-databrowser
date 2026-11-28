<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="series-filters"
    @submit.prevent="applyTexts"
  >
    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{ t('viewers.timeseries.filters.q') }}</span>
      <input
        v-model="q"
        type="search"
        class="rounded-sm border-gray-400 text-sm"
        data-test="series-filter-q"
        @change="applyTexts"
      />
    </label>

    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.timeseries.filters.type')
      }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="state.types[0] ?? ''"
        data-test="series-filter-type"
        @change="setType(($event.target as HTMLSelectElement).value)"
      >
        <option value="">{{ t('viewers.timeseries.filters.allTypes') }}</option>
        <option
          v-for="option in typeOptions"
          :key="option.tname"
          :value="option.tname"
        >
          {{
            option.description && option.description !== option.tname
              ? `${option.description} (${option.tname})`
              : option.tname
          }}
        </option>
      </select>
    </label>

    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.timeseries.filters.stations')
      }}</span>
      <input
        v-model="stations"
        type="text"
        class="rounded-sm border-gray-400 text-sm"
        :placeholder="t('viewers.timeseries.filters.stationsHint')"
        data-test="series-filter-stations"
        @change="applyTexts"
      />
    </label>

    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.timeseries.filters.period')
      }}</span>
      <input
        v-model="periods"
        type="text"
        inputmode="numeric"
        class="rounded-sm border-gray-400 text-sm"
        :placeholder="t('viewers.timeseries.filters.periodHint')"
        data-test="series-filter-period"
        @change="applyTexts"
      />
    </label>

    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.timeseries.filters.active')
      }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="choiceOf(state.active)"
        data-test="series-filter-active"
        @change="
          emit('update', {
            active: flagOf(($event.target as HTMLSelectElement).value),
          })
        "
      >
        <option value="">{{ t('viewers.timeseries.filters.any') }}</option>
        <option value="1">{{ t('viewers.timeseries.series.active') }}</option>
        <option value="0">{{ t('viewers.timeseries.series.inactive') }}</option>
      </select>
    </label>

    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.timeseries.filters.forecast')
      }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="choiceOf(state.forecast)"
        data-test="series-filter-forecast"
        @change="
          emit('update', {
            forecast: flagOf(($event.target as HTMLSelectElement).value),
          })
        "
      >
        <option value="">{{ t('viewers.timeseries.filters.any') }}</option>
        <option value="1">
          {{ t('viewers.timeseries.filters.forecastOnly') }}
        </option>
        <option value="0">
          {{ t('viewers.timeseries.filters.forecastNone') }}
        </option>
      </select>
    </label>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { SeriesScope } from '../../../timeseries/seriesScope';
import { useDataTypes } from '../../../timeseries/useTimeseries';
import { SeriesListState } from '../urlState';

const props = defineProps<{ state: SeriesListState; scope?: SeriesScope }>();

const emit = defineEmits<{ update: [Partial<SeriesListState>] }>();

const { t } = useI18n();

const { data: dataTypes } = useDataTypes(computed(() => props.scope));

// A type of the address that the list does not know is offered too
const typeOptions = computed(() => {
  const known = dataTypes.value ?? [];
  const missing = props.state.types
    .filter((tname) => !known.some((option) => option.tname === tname))
    .map((tname) => ({ tname, description: undefined }));
  return [...missing, ...known];
});

const setType = (tname: string) =>
  emit('update', { types: tname === '' ? [] : [tname] });

const list = (text: string) =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '');

const q = ref('');
const stations = ref('');
const periods = ref('');
watch(
  () => props.state,
  (state) => {
    q.value = state.q ?? '';
    stations.value = state.stations.join(', ');
    periods.value = state.periods.join(', ');
  },
  { immediate: true }
);

const applyTexts = () => {
  const patch: Partial<SeriesListState> = {
    q: q.value.trim() || undefined,
    stations: list(stations.value),
    periods: list(periods.value)
      .map(Number)
      .filter((p) => Number.isSafeInteger(p) && p > 0),
  };
  const changed =
    patch.q !== props.state.q ||
    patch.stations!.join() !== props.state.stations.join() ||
    patch.periods!.join() !== props.state.periods.join();
  if (changed) emit('update', patch);
};

const choiceOf = (value: boolean | undefined) =>
  value == null ? '' : value ? '1' : '0';
const flagOf = (choice: string) => (choice === '' ? undefined : choice === '1');
</script>
