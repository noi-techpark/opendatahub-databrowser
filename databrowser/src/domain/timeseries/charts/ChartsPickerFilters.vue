<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- What the picker lists and where Add puts it: distribution, target chart,
search by station or data type and active series only -->
<template>
  <div class="flex flex-col gap-3 border-b border-gray-300 p-4 text-sm">
    <ToolBoxField
      v-slot="{ id }"
      :label="t('timeseries.charts.picker.distribution')"
    >
      <SelectCombobox
        :id="id"
        :model-value="distributionId"
        :options="distributionOptions"
        :label="t('timeseries.charts.picker.distribution')"
        :placeholder="t('timeseries.charts.picker.distributionSearch')"
        :no-results="t('timeseries.charts.picker.noDistribution')"
        data-test="charts-picker-distribution"
        @update:model-value="emit('update', { distribution: $event })"
      />
    </ToolBoxField>
    <ToolBoxField v-slot="{ id }" :label="t('timeseries.charts.picker.addTo')">
      <SelectCustom
        :id="id"
        :model-value="targetValue"
        :options="targetOptions"
        :size="SelectSize.sm"
        data-test="charts-picker-target"
        @update:model-value="setTarget(String($event))"
      />
    </ToolBoxField>
    <form
      class="flex items-stretch gap-2"
      role="search"
      @submit.prevent="search"
    >
      <InputCustom
        v-model="text"
        type="search"
        class="min-w-0 flex-1"
        input-classes="w-full text-sm"
        :placeholder="t('timeseries.charts.picker.search')"
        :aria-label="t('timeseries.charts.picker.search')"
        data-test="charts-picker-search"
      />
      <ButtonCustom :size="Size.sm" class="px-4" type="submit">
        {{ t('timeseries.charts.picker.searchButton') }}
      </ButtonCustom>
    </form>
    <CheckboxCustom
      :model-value="picker.activeOnly"
      :label="t('timeseries.charts.picker.activeOnly')"
      @update:model-value="emit('update', { activeOnly: $event })"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size } from '@/components/button/types';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import InputCustom from '@/components/input/InputCustom.vue';
import SelectCombobox from '@/components/select/SelectCombobox.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize } from '@/components/select/types';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import type { ChartPanel } from '../chartsUrlState';
import type { PickerState } from './pickerUrlState';

const props = defineProps<{
  picker: PickerState;
  panels: ChartPanel[];
  distributions: { id: string; title: string }[];
  distributionId?: string;
}>();

const emit = defineEmits<{ update: [patch: Partial<PickerState>] }>();

const { t } = useI18n();

const distributionOptions = computed(() =>
  props.distributions.map(({ id, title }) => ({
    value: id,
    label: title,
    detail: id,
  }))
);

const targetOptions = computed(() => [
  { value: 'auto', label: t('timeseries.charts.picker.toUnit') },
  ...props.panels.map((panel, i) => ({
    value: panel.id,
    label: t('timeseries.charts.chartN', { n: i + 1 }),
  })),
  { value: 'new', label: t('timeseries.charts.picker.toNew') },
]);

const targetValue = computed(() => {
  const { target } = props.picker;
  return typeof target === 'string' ? target : target.panel;
});

const setTarget = (value: string) =>
  emit('update', {
    target: value === 'auto' || value === 'new' ? value : { panel: value },
  });

// The text is a draft until Search; the address holds the applied one
const text = ref(props.picker.q ?? '');
watch(
  () => props.picker.q,
  (q) => {
    text.value = q ?? '';
  }
);
const search = () => emit('update', { q: text.value.trim() || undefined });
</script>
