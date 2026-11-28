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
    <ToolBoxField v-slot="{ id }" :label="t('viewers.timeseries.filters.q')">
      <InputCustom
        :id="id"
        v-model="q"
        type="search"
        input-classes="text-sm"
        data-test="series-filter-q"
        @change="applyTexts"
      />
    </ToolBoxField>
    <ToolBoxField v-slot="{ id }" :label="t('viewers.timeseries.filters.type')">
      <SelectCustom
        :id="id"
        :model-value="state.types[0] ?? ''"
        :options="typeOptions"
        :size="SelectSize.sm"
        data-test="series-filter-type"
        @update:model-value="setType(String($event))"
      />
    </ToolBoxField>
    <ToolBoxField
      v-slot="{ id }"
      :label="t('viewers.timeseries.filters.stations')"
    >
      <InputCustom
        :id="id"
        v-model="stations"
        type="text"
        input-classes="text-sm"
        :placeholder="t('viewers.timeseries.filters.stationsHint')"
        data-test="series-filter-stations"
        @change="applyTexts"
      />
    </ToolBoxField>
    <ToolBoxField
      v-slot="{ id }"
      :label="t('viewers.timeseries.filters.period')"
    >
      <InputCustom
        :id="id"
        v-model="periods"
        type="text"
        inputmode="numeric"
        input-classes="text-sm"
        :placeholder="t('viewers.timeseries.filters.periodHint')"
        data-test="series-filter-period"
        @change="applyTexts"
      />
    </ToolBoxField>
    <ToolBoxField
      v-slot="{ id }"
      :label="t('viewers.timeseries.filters.active')"
    >
      <SelectCustom
        :id="id"
        :model-value="choiceOf(state.active)"
        :options="activeOptions"
        :size="SelectSize.sm"
        data-test="series-filter-active"
        @update:model-value="emit('update', { active: flagOf($event) })"
      />
    </ToolBoxField>
    <ToolBoxField
      v-slot="{ id }"
      :label="t('viewers.timeseries.filters.forecast')"
    >
      <SelectCustom
        :id="id"
        :model-value="choiceOf(state.forecast)"
        :options="forecastOptions"
        :size="SelectSize.sm"
        data-test="series-filter-forecast"
        @update:model-value="emit('update', { forecast: flagOf($event) })"
      />
    </ToolBoxField>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import InputCustom from '@/components/input/InputCustom.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize, type SelectValue } from '@/components/select/types';
import ToolBoxField from '../../../datasets/ui/toolBox/ToolBoxField.vue';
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
  return [
    { label: t('viewers.timeseries.filters.allTypes'), value: '' },
    ...[...missing, ...known].map(({ tname, description }) => ({
      label:
        description && description !== tname
          ? `${description} (${tname})`
          : tname,
      value: tname,
    })),
  ];
});

const triState = (on: string, off: string) => [
  { label: t('viewers.timeseries.filters.any'), value: '' },
  { label: t(on), value: '1' },
  { label: t(off), value: '0' },
];
const activeOptions = computed(() =>
  triState(
    'viewers.timeseries.series.active',
    'viewers.timeseries.series.inactive'
  )
);
const forecastOptions = computed(() =>
  triState(
    'viewers.timeseries.filters.forecastOnly',
    'viewers.timeseries.filters.forecastNone'
  )
);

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
  const next = {
    q: q.value.trim() || undefined,
    stations: list(stations.value),
    periods: list(periods.value)
      .map(Number)
      .filter((p) => Number.isSafeInteger(p) && p > 0),
  };
  const changed =
    next.q !== props.state.q ||
    next.stations.join() !== props.state.stations.join() ||
    next.periods.join() !== props.state.periods.join();
  if (changed) emit('update', next);
};

const choiceOf = (value: boolean | undefined) =>
  value == null ? '' : value ? '1' : '0';
const flagOf = (choice: SelectValue | undefined) =>
  choice === '' || choice == null ? undefined : choice === '1';
</script>
