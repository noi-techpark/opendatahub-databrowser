<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    ref="root"
    class="flex flex-wrap items-center gap-x-3 gap-y-1"
    data-test="range-picker"
  >
    <DateRangePicker
      v-bind="calendarLabels"
      class="max-w-full"
      :model-value="value"
      :preset="selection.kind === 'preset' ? selection.id : undefined"
      :presets="pickerPresets"
      with-time
      :max-span-days="limit ?? undefined"
      :locale="intlLocale"
      :label="t('timeseries.range.label')"
      :placeholder="t('timeseries.range.dialog')"
      :dialog-label="t('timeseries.range.dialog')"
      :presets-label="t('timeseries.range.presetsLabel')"
      :start-label="t('timeseries.range.from')"
      :end-label="t('timeseries.range.to')"
      :hint="limit == null ? undefined : t('timeseries.range.limit')"
      :invalid-label="t('timeseries.range.refused.invalid')"
      :too-long-label="t('timeseries.range.refused.too-long')"
      data-test="range-field"
      @apply="apply"
      @cancel="focusFieldOnceClosed"
    />
    <span
      v-if="limit != null"
      class="text-xs text-gray-700"
      data-test="range-limit"
    >
      {{ t('timeseries.range.limit') }}
      <button
        v-if="offersSignIn"
        type="button"
        class="underline"
        data-test="range-sign-in"
        @click="signIn"
      >
        {{ t('timeseries.range.signIn') }}
      </button>
    </span>
  </div>
</template>

<script setup lang="ts">
import { DateRangePicker } from 'opendatahub-vue-design';
import type { DateRange, DateRangePreset } from 'opendatahub-vue-design';
import { computed, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDesignLabels } from '@/designSystem/designLabels';
import { useIntlLocale } from '@/designSystem/intlLocale';
import {
  RangePresetId,
  RangeSelection,
  TimeRange,
  resolvePreset,
} from '../ranges';
import { useRangeLimit } from '../useRangeLimit';

const props = defineProps<{
  selection: RangeSelection;
  presets: readonly RangePresetId[];
  // The range on display, a preset's resolved against the current minute
  range: TimeRange;
}>();

const emit = defineEmits<{ 'update:selection': [RangeSelection] }>();

const { t } = useI18n();
const intlLocale = useIntlLocale();
const calendarLabels = useDesignLabels('designSystem.calendar');
const { limit, offersSignIn, signIn } = useRangeLimit();

const toDates = (range: TimeRange): DateRange => ({
  from: new Date(range.from),
  to: new Date(range.to),
});

const value = computed(() => toDates(props.range));

const pickerPresets = computed<DateRangePreset[]>(() =>
  props.presets.map((id) => ({
    id,
    label: t(`timeseries.range.presets.${id}`),
    range: (now) => toDates(resolvePreset(id, now.getTime())),
  }))
);

const isPresetId = (id: string): id is RangePresetId =>
  props.presets.some((preset) => preset === id);

const root = ref<HTMLElement>();
let stopWaiting: (() => void) | undefined;

// The phone sheet's focus scope hands focus back to the calendar day that had
// it before the scope mounted, and that day goes with the sheet. Remove once
// the design library's sheet returns focus to its trigger itself.
const focusFieldOnceClosed = () => {
  stopWaiting?.();
  const focusField = () =>
    root.value
      ?.querySelector<HTMLElement>('[data-test="range-field"]')
      ?.focus();
  const sheet = document.querySelector('[role="dialog"][data-state="open"]');
  const observer = new MutationObserver(() => {
    if (sheet?.isConnected) return;
    stopWaiting?.();
    focusField();
  });
  stopWaiting = () => {
    observer.disconnect();
    stopWaiting = undefined;
  };
  observer.observe(document.body, { childList: true, subtree: true });
};

onBeforeUnmount(() => stopWaiting?.());

const apply = ({ range, preset }: { range: DateRange; preset?: string }) => {
  focusFieldOnceClosed();
  if (preset != null && isPresetId(preset)) {
    emit('update:selection', { kind: 'preset', id: preset });
    return;
  }
  emit('update:selection', {
    kind: 'custom',
    from: range.from.getTime(),
    to: range.to.getTime(),
  });
};
</script>
