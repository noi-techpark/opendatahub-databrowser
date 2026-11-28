<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One series of the picker: its tick, name, period and latest value; a leaf of a
JSON series is indented below it -->
<template>
  <li
    class="flex items-start gap-3 py-2 pr-4"
    :class="item.info.ref.leaf ? 'pl-10' : 'pl-4'"
    data-test="charts-picker-item"
  >
    <CheckboxCustom
      v-if="item.placed != null"
      :model-value="item.shown || ticked"
      :disabled="item.shown"
      :aria-label="
        t('timeseries.charts.picker.select', {
          series: item.info.label,
          station: item.info.stationName ?? item.info.ref.scode,
        })
      "
      class="mt-0.5"
      @update:model-value="emit('tick', $event)"
    />
    <span v-else class="w-5 shrink-0"></span>
    <div class="min-w-0 flex-1 text-sm leading-snug">
      <p class="flex flex-wrap items-center gap-2">
        <span class="font-semibold">{{
          item.info.ref.leaf ?? item.info.dataType
        }}</span>
        <TagCustom
          v-if="item.shown"
          :text="t('timeseries.charts.picker.shown')"
          type="green"
          size="xs"
        />
        <TagCustom
          v-if="item.info.forecast"
          :text="t('timeseries.charts.forecast')"
          type="blue"
          size="xs"
        />
      </p>
      <p v-if="!item.info.ref.leaf" class="truncate">
        {{ item.info.stationName ?? item.info.ref.scode }}
      </p>
      <p class="text-xs text-gray-700">
        <template v-if="!item.info.ref.leaf"
          >{{ item.info.ref.scode }} ·
        </template>
        {{
          t('timeseries.charts.every', {
            period: periodText(item.info.ref.mperiod),
          })
        }}
      </p>
    </div>
    <SeriesValue
      :value="item.info.value"
      :kind="item.info.kind"
      :unit="item.info.unit"
      with-unit
      class="shrink-0 text-right text-sm"
    />
  </li>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import TagCustom from '@/components/tag/TagCustom.vue';
import SeriesValue from '../ui/SeriesValue.vue';
import { usePeriodText } from '../ui/usePeriodText';
import type { PickerItem } from './usePickerItems';

defineProps<{ item: PickerItem; ticked: boolean }>();

const emit = defineEmits<{ tick: [on: boolean] }>();

const { t } = useI18n();
const periodText = usePeriodText();
</script>
