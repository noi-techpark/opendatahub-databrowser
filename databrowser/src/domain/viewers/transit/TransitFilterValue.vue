<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The value of a filter in the form the service parses for the column's
type: a choice for an enum or a boolean, text with its format otherwise -->
<template>
  <ToolBoxField
    v-slot="{ id }"
    :label="t('viewers.transit.filters.value')"
    secondary
  >
    <SelectCustom
      v-if="choices != null"
      :id="id"
      :model-value="modelValue"
      :options="choices"
      :size="SelectSize.sm"
      :z-index="30"
      data-test="transit-filter-value"
      @update:model-value="emit('update:modelValue', String($event))"
    />
    <InputCustom
      v-else
      :id="id"
      :model-value="modelValue"
      :placeholder="placeholder"
      :inputmode="numeric ? 'decimal' : undefined"
      input-classes="text-sm"
      data-test="transit-filter-value"
      @update:model-value="emit('update:modelValue', String($event))"
    />
  </ToolBoxField>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import InputCustom from '@/components/input/InputCustom.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize } from '@/components/select/types';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import type { ColumnDescriptor } from './api/types';

const props = defineProps<{ column: ColumnDescriptor; modelValue: string }>();

const emit = defineEmits<{ 'update:modelValue': [string] }>();

const { t } = useI18n();

// No value is chosen until one is picked: an empty filter is not applied
const choices = computed(() => {
  const labels: Record<string, string> | undefined =
    props.column.type === 'boolean'
      ? {
          '1': t('viewers.transit.value.yes'),
          '0': t('viewers.transit.value.no'),
        }
      : props.column.type === 'enum'
        ? props.column.values
        : undefined;
  return labels == null
    ? undefined
    : [
        {
          label: t('viewers.transit.filters.choose'),
          value: '',
          disabled: true,
        },
        ...Object.entries(labels).map(([value, label]) => ({
          label: `${label} (${value})`,
          value,
        })),
      ];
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
