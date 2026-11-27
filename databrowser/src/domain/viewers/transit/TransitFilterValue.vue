<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The value of a filter in the form the service parses for the column's
type: a choice for an enum or a boolean, text with its format otherwise -->
<template>
  <label class="flex flex-col gap-1">
    <span class="text-xs text-gray-700">{{
      t('viewers.transit.filters.value')
    }}</span>
    <select
      v-if="choices != null"
      class="rounded-sm border-gray-400 text-sm"
      :value="modelValue"
      data-test="transit-filter-value"
      @change="
        emit('update:modelValue', ($event.target as HTMLSelectElement).value)
      "
    >
      <option value="" disabled>
        {{ t('viewers.transit.filters.choose') }}
      </option>
      <option v-for="(label, value) in choices" :key="value" :value="value">
        {{ label }} ({{ value }})
      </option>
    </select>
    <input
      v-else
      class="rounded-sm border-gray-400 text-sm"
      :value="modelValue"
      :placeholder="placeholder"
      :inputmode="numeric ? 'decimal' : undefined"
      data-test="transit-filter-value"
      @input="
        emit('update:modelValue', ($event.target as HTMLInputElement).value)
      "
    />
  </label>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDescriptor } from './api/types';

const props = defineProps<{ column: ColumnDescriptor; modelValue: string }>();

const emit = defineEmits<{ 'update:modelValue': [string] }>();

const { t } = useI18n();

const choices = computed(() => {
  if (props.column.type === 'boolean') {
    return {
      '1': t('viewers.transit.value.yes'),
      '0': t('viewers.transit.value.no'),
    };
  }
  return props.column.type === 'enum' ? props.column.values : undefined;
});

const formats: Partial<Record<ColumnDescriptor['type'], string>> = {
  date: 'YYYYMMDD',
  time: 'HH:MM:SS',
  datetime: 'YYYY-MM-DDTHH:MM:SSZ',
};

const placeholder = computed(
  () =>
    formats[props.column.type] ?? t('viewers.transit.filters.valuePlaceholder')
);

const numeric = computed(() =>
  ['integer', 'number', 'latitude', 'longitude'].includes(props.column.type)
);
</script>
