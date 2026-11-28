<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex flex-col gap-2" data-test="range-picker">
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div
        class="flex flex-wrap items-center gap-1"
        role="group"
        :aria-label="t('timeseries.range.label')"
      >
        <ButtonCustom
          v-for="id in presets"
          :key="id"
          :variant="isPreset(id) ? Variant.soft : Variant.ghost"
          :size="Size.xs"
          class="px-3 py-1.5 font-semibold"
          :aria-pressed="isPreset(id)"
          :data-test="`range-preset-${id}`"
          @click="emit('update:selection', { kind: 'preset', id })"
        >
          {{ t(`timeseries.range.presets.${id}`) }}
        </ButtonCustom>
        <ButtonCustom
          :variant="isCustom ? Variant.soft : Variant.ghost"
          :size="Size.xs"
          class="px-3 py-1.5 font-semibold"
          :aria-pressed="isCustom"
          :aria-expanded="customOpen"
          data-test="range-custom"
          @click="toggleCustom"
        >
          {{ t('timeseries.range.custom') }}
        </ButtonCustom>
      </div>
      <span class="text-xs text-gray-700">{{
        t('timeseries.range.limit')
      }}</span>
    </div>

    <form
      v-if="customOpen"
      class="flex flex-wrap items-end gap-2 text-sm"
      data-test="range-custom-form"
      @submit.prevent="apply"
    >
      <ToolBoxField
        v-slot="{ id }"
        secondary
        :label="t('timeseries.range.from')"
      >
        <InputCustom
          :id="id"
          v-model="from"
          type="datetime-local"
          input-classes="text-sm"
          data-test="range-from"
        />
      </ToolBoxField>
      <ToolBoxField v-slot="{ id }" secondary :label="t('timeseries.range.to')">
        <InputCustom
          :id="id"
          v-model="to"
          type="datetime-local"
          input-classes="text-sm"
          data-test="range-to"
        />
      </ToolBoxField>
      <ButtonCustom
        type="submit"
        :size="Size.xs"
        class="px-3 py-1.5"
        data-test="range-apply"
      >
        {{ t('timeseries.range.apply') }}
      </ButtonCustom>
      <p
        v-if="refusal"
        role="alert"
        class="w-full text-xs text-hint-error"
        data-test="range-refusal"
      >
        {{ t(`timeseries.range.refused.${refusal}`) }}
      </p>
    </form>
  </div>
</template>

<script setup lang="ts">
import { format, isValid, parse } from 'date-fns';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import InputCustom from '@/components/input/InputCustom.vue';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import {
  checkRange,
  RangePresetId,
  RangeRefusal,
  RangeSelection,
  TimeRange,
} from '../ranges';

const props = defineProps<{
  selection: RangeSelection;
  presets: readonly RangePresetId[];
  // The range on display, the start of a custom one
  range: TimeRange;
}>();

const emit = defineEmits<{ 'update:selection': [RangeSelection] }>();

const { t } = useI18n();

const isPreset = (id: RangePresetId) =>
  props.selection.kind === 'preset' && props.selection.id === id;

const isCustom = computed(() => props.selection.kind === 'custom');
const customOpen = ref(isCustom.value);
watch(
  () => props.selection.kind,
  (kind) => {
    if (kind === 'custom') customOpen.value = true;
  }
);

// The inputs read and write the person's local time
const INPUT_FORMAT = "yyyy-MM-dd'T'HH:mm";
const toInput = (ms: number) => format(ms, INPUT_FORMAT);
const fromInput = (text: string) => {
  const date = parse(text, INPUT_FORMAT, new Date());
  return isValid(date) ? date.getTime() : NaN;
};

const from = ref(toInput(props.range.from));
const to = ref(toInput(props.range.to));
const refusal = ref<RangeRefusal>();

const toggleCustom = () => {
  customOpen.value = !customOpen.value;
  if (customOpen.value) {
    from.value = toInput(props.range.from);
    to.value = toInput(props.range.to);
    refusal.value = undefined;
  }
};

const custom = computed(() => ({
  from: fromInput(from.value),
  to: fromInput(to.value),
}));

const apply = () => {
  const check = checkRange(custom.value);
  refusal.value = check.ok ? undefined : check.reason;
  if (check.ok) {
    emit('update:selection', { kind: 'custom', ...custom.value });
  }
};
</script>
