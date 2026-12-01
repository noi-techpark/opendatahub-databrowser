<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <aside
    ref="panel"
    role="dialog"
    :aria-labelledby="titleId"
    tabindex="-1"
    class="fixed inset-0 z-30 flex flex-col bg-white outline-none md:sticky md:top-0 md:z-auto md:max-h-[calc(100dvh-var(--picker-top))] md:w-96 md:shrink-0 md:self-start md:border-l md:border-gray-300"
    :style="{ '--picker-top': `${Math.max(0, top)}px` }"
    data-test="charts-picker"
    @keydown.esc="emit('close')"
  >
    <header class="flex items-center gap-2 bg-gray-50 px-4 py-3">
      <h2 :id="titleId" class="font-semibold">
        {{ t('timeseries.charts.picker.title') }}
      </h2>
      <button
        type="button"
        class="ml-auto rounded-sm p-1 hover:bg-gray-100"
        :aria-label="t('timeseries.charts.picker.close')"
        data-test="charts-picker-close"
        @click="emit('close')"
      >
        <IconClose class="size-5" />
      </button>
    </header>

    <ChartsPickerFilters
      :picker="picker"
      :panels="panels"
      :distributions="distributions"
      :distribution-id="distribution?.id"
      @update="update"
    />

    <div class="flex-1 overflow-y-auto" :aria-busy="isFetching">
      <p
        v-if="error != null"
        role="alert"
        class="m-4 bg-hint-error-secondary px-3 py-2 text-sm text-hint-error"
      >
        {{ t(`timeseries.errors.${errorReason(error)}`) }}
      </p>
      <p
        v-else-if="items.length === 0"
        class="p-4 text-sm text-gray-700"
        data-test="charts-picker-empty"
      >
        {{
          isFetching
            ? t('timeseries.charts.picker.loading')
            : t('timeseries.charts.picker.none')
        }}
      </p>
      <ul v-else class="divide-y divide-gray-200">
        <ChartsPickerItem
          v-for="item in items"
          :key="item.info.key"
          :item="item"
          :ticked="ticked.has(item.info.key)"
          @tick="tick(item.info.key, $event)"
        />
      </ul>
      <div v-if="hasMore || offset > 0" class="flex justify-end gap-2 p-3">
        <ButtonCustom
          :variant="Variant.ghost"
          :size="Size.xs"
          :disabled="offset === 0"
          @click="update({ offset: Math.max(0, offset - PICKER_PAGE) })"
        >
          {{ t('datasets.listView.previousPage') }}
        </ButtonCustom>
        <ButtonCustom
          :variant="Variant.ghost"
          :size="Size.xs"
          :disabled="!hasMore"
          data-test="charts-picker-next"
          @click="update({ offset: offset + PICKER_PAGE })"
        >
          {{ t('datasets.listView.nextPage') }}
        </ButtonCustom>
      </div>
    </div>

    <footer
      class="flex items-center gap-3 border-t border-gray-300 bg-white px-4 py-3"
    >
      <span class="text-sm">{{
        t('timeseries.charts.picker.selected', { count: ticked.size })
      }}</span>
      <ButtonCustom
        class="ml-auto px-4 py-2"
        :size="Size.xs"
        :disabled="ticked.size === 0"
        data-test="charts-picker-add"
        @click="add"
      >
        {{ t('timeseries.charts.picker.add') }}
      </ButtonCustom>
    </footer>
  </aside>
</template>

<script setup lang="ts">
import { useElementBounding } from '@vueuse/core';
import { computed, onMounted, toRef, useId, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import IconClose from '@/components/svg/IconClose.vue';
import { ChartPanel } from '../chartsUrlState';
import { PlacedSeries, PlacementTarget } from '../placement';
import { errorReason } from '../timeseriesErrors';
import ChartsPickerFilters from './ChartsPickerFilters.vue';
import ChartsPickerItem from './ChartsPickerItem.vue';
import { PickerState } from './pickerUrlState';
import { usePickerDistribution } from './usePickerDistribution';
import { PICKER_PAGE, usePickerItems } from './usePickerItems';
import { usePickerTicks } from './usePickerTicks';

const props = defineProps<{
  picker: PickerState;
  panels: ChartPanel[];
  // Keys on the charts already
  shown: string[];
}>();

const emit = defineEmits<{
  update: [PickerState];
  add: [series: PlacedSeries[], target: PlacementTarget];
  close: [];
}>();

const { t } = useI18n();

const picker = toRef(props, 'picker');
const shown = toRef(props, 'shown');

const { distributions, distribution } = usePickerDistribution(picker, shown);
const { items, hasMore, error, isFetching } = usePickerItems(
  picker,
  distribution,
  shown
);
const { ticked, tick, take } = usePickerTicks(items);

const offset = computed(() => props.picker.offset);

// A new distribution, search or filter starts at the first page
const update = (patch: Partial<PickerState>) =>
  emit('update', {
    ...props.picker,
    ...('offset' in patch ? {} : { offset: 0 }),
    ...patch,
  });

const add = () => emit('add', take(), props.picker.target);

// On a phone the picker covers the page: the focus moves into it
const titleId = useId();
const panel = useTemplateRef<HTMLElement>('panel');
// The panel sticks to the top of the window but starts below the header, so
// its height is what is left of the window under its top, which keeps the
// footer in view while the list scrolls
const { top } = useElementBounding(panel);
onMounted(() => panel.value?.focus());
</script>
