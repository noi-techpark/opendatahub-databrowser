<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <section
    class="rounded-sm border border-gray-300 bg-white"
    :aria-labelledby="titleId"
    data-test="charts-panel"
  >
    <header
      class="flex items-center gap-2 border-b border-gray-300 px-3 py-2 md:px-4"
    >
      <h2 :id="titleId" class="font-semibold">
        {{ t('timeseries.charts.chartN', { n: panel.index + 1 }) }}
        <span v-if="unitText" class="font-normal text-gray-700"
          >· {{ unitText }}</span
        >
      </h2>
      <div class="ml-auto flex items-center gap-1">
        <button
          type="button"
          class="rounded-sm p-1.5 text-green-500 hover:bg-gray-100 disabled:text-gray-400"
          :disabled="first"
          :aria-label="t('timeseries.charts.panelUp')"
          data-test="charts-panel-up"
          @click="emit('shift', -1)"
        >
          <IconStrokedArrowDown class="size-5 rotate-180 stroke-current" />
        </button>
        <button
          type="button"
          class="rounded-sm p-1.5 text-green-500 hover:bg-gray-100 disabled:text-gray-400"
          :disabled="last"
          :aria-label="t('timeseries.charts.panelDown')"
          data-test="charts-panel-down"
          @click="emit('shift', 1)"
        >
          <IconStrokedArrowDown class="size-5 stroke-current" />
        </button>
        <button
          type="button"
          class="rounded-sm p-1.5 text-green-500 hover:bg-gray-100"
          :aria-label="t('timeseries.charts.removeChart')"
          data-test="charts-panel-remove"
          @click="emit('remove')"
        >
          <IconTrash class="size-4" />
        </button>
      </div>
    </header>

    <div class="p-3 md:px-4">
      <TimeseriesChart
        :series="panel.series"
        :range="range"
        :now="now"
        :loading="panel.loading"
        :error="panel.error"
        :value-row="valueRow"
      />
      <p
        v-for="text in panel.failed"
        :key="text"
        role="alert"
        class="mt-1 text-xs text-hint-error"
        data-test="charts-panel-failed"
      >
        {{ text }}
      </p>
      <p v-if="panel.notDrawn.length > 0" class="mt-1 text-xs text-gray-700">
        {{
          t('timeseries.charts.notDrawn', {
            series: panel.notDrawn.join(', '),
          })
        }}
      </p>
    </div>

    <footer class="flex justify-end border-t border-gray-300 px-3 py-2 md:px-4">
      <ButtonCustom
        :variant="Variant.ghost"
        :size="Size.xs"
        class="px-3 py-1.5"
        :disabled="csvRows === 0"
        data-test="charts-panel-csv"
        @click="exportCsv"
      >
        {{ t('timeseries.charts.exportCsv') }}
      </ButtonCustom>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import TimeseriesChart from '@/components/chart/TimeseriesChart.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';
import IconTrash from '@/components/svg/IconTrash.vue';
import { toCsv } from '../csv';
import { TimeRange } from '../ranges';
import type { PanelView } from './chartsPanels';

const props = defineProps<{
  panel: PanelView;
  range: TimeRange;
  now?: number;
  first: boolean;
  last: boolean;
  valueRow: boolean;
}>();

const emit = defineEmits<{ shift: [by: -1 | 1]; remove: [] }>();

const { t } = useI18n();
const titleId = useId();

const unitText = computed(() =>
  props.panel.units
    .map((unit) => unit || t('components.chart.unitless'))
    .join(', ')
);

const csvRows = computed(() =>
  props.panel.csv.reduce((n, s) => n + s.points.length, 0)
);

const exportCsv = () => {
  const blob = new Blob(
    [
      toCsv(props.panel.csv, {
        series: t('timeseries.charts.csv.series'),
        station: t('timeseries.charts.csv.station'),
        dataType: t('timeseries.charts.csv.dataType'),
        unit: t('timeseries.charts.csv.unit'),
        time: t('timeseries.charts.csv.time'),
        value: t('timeseries.charts.csv.value'),
      }),
    ],
    { type: 'text/csv;charset=utf-8' }
  );
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = t('timeseries.charts.csvName', {
    n: props.panel.index + 1,
  });
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};
</script>
