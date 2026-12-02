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
        <label
          class="mr-2 flex items-center gap-2 text-sm"
          data-test="charts-panel-gaps"
        >
          <ToggleCustom
            :model-value="panel.showGaps"
            inactive-border-class="border-gray-400"
            inactive-bg-class="bg-gray-400"
            @update:model-value="emit('showGaps', $event)"
          />
          {{ t('timeseries.charts.showGaps') }}
        </label>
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
      <SeriesChart
        v-bind="chartText"
        :series="panel.series"
        :hidden="panel.hidden"
        @update:hidden="emit('hide', $event)"
        :gaps="panel.gaps"
        :range="range"
        :now="now"
        :loading="panel.loading"
        :error="panel.error"
        :value-row="valueRow"
      />
      <p
        v-for="text in failedShown"
        :key="text"
        role="alert"
        class="mt-1 text-xs text-hint-error"
        data-test="charts-panel-failed"
      >
        {{ text }}
      </p>
      <p
        v-if="failedMore > 0"
        class="mt-1 text-xs text-hint-error"
        data-test="charts-panel-failed-more"
      >
        {{ t('timeseries.charts.failedMore', failedMore) }}
      </p>
      <button
        v-if="panel.retry"
        type="button"
        class="mt-1 text-sm font-semibold text-green-500 underline disabled:text-gray-500 disabled:no-underline"
        :disabled="panel.retrying"
        :aria-busy="panel.retrying"
        data-test="charts-panel-retry"
        @click="panel.retry"
      >
        {{
          panel.retrying
            ? t('timeseries.charts.retrying')
            : t('timeseries.charts.retry')
        }}
      </button>
      <p v-if="panel.notDrawn.length > 0" class="mt-1 text-xs text-gray-700">
        {{
          t('timeseries.charts.notDrawn', {
            series: panel.notDrawn.join(', '),
          })
        }}
      </p>
    </div>

    <footer
      class="flex flex-wrap justify-end gap-2 border-t border-gray-300 px-3 py-2 md:px-4"
    >
      <template v-if="consoleUrl">
        <p
          v-if="pin.reason"
          :id="pinReasonId"
          class="mr-auto self-center text-caption text-ink-muted"
          data-test="charts-panel-pin-reason"
        >
          {{ pin.reason }}
        </p>
        <ButtonCustom
          :variant="Variant.ghost"
          :size="Size.xs"
          class="inline-flex items-center px-3 py-1.5"
          :href="pin.link"
          :target="pin.link ? '_blank' : undefined"
          :rel="pin.link ? 'noopener' : undefined"
          :unavailable="pin.link == null"
          :aria-label="pin.link ? t('timeseries.charts.pinNewTab') : undefined"
          :aria-describedby="pin.reason ? pinReasonId : undefined"
          data-test="charts-panel-pin"
        >
          <OdhPin class="mr-1.5 size-4 text-green-400" />
          {{ t('timeseries.charts.pin') }}
        </ButtonCustom>
      </template>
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
import { SeriesChart } from 'opendatahub-vue-design';
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import { useSeriesChartText } from '@/components/chart/useSeriesChartText';
import OdhPin from '@/components/svg/odh/OdhPin.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';
import IconTrash from '@/components/svg/IconTrash.vue';
import ToggleCustom from '@/components/toggle/ToggleCustom.vue';
import { consoleUrl } from '@/config/utils';
import { chartPinLink } from '@/domain/pin/pinLink';
import { toCsv } from '../csv';
import { RangeSelection, TimeRange } from '../ranges';
import { chartPinPayload } from './chartPin';
import type { PanelView } from './chartsPanels';

const props = defineProps<{
  panel: PanelView;
  selection: RangeSelection;
  range: TimeRange;
  now?: number;
  first: boolean;
  last: boolean;
  valueRow: boolean;
}>();

const emit = defineEmits<{
  shift: [by: -1 | 1];
  remove: [];
  hide: [keys: string[]];
  showGaps: [show: boolean];
}>();

const { t } = useI18n();
const chartText = useSeriesChartText();
const titleId = useId();
const pinReasonId = useId();

// A chart of many series names the first that failed, and counts the rest
const FAILED_NAMED = 5;
const failedShown = computed(() => props.panel.failed.slice(0, FAILED_NAMED));
const failedMore = computed(() =>
  Math.max(0, props.panel.failed.length - FAILED_NAMED)
);

const unitText = computed(() =>
  props.panel.units
    .map((unit) => unit || t('components.chart.unitless'))
    .join(', ')
);

// The link that pins this chart to the console, or why there is none
const pin = computed(() => {
  const payload = chartPinPayload(
    props.panel.pinned,
    props.selection,
    props.range
  );
  if (payload == null) {
    return { link: undefined, reason: t('timeseries.charts.pinNothing') };
  }
  const link = consoleUrl ? chartPinLink(consoleUrl, payload) : undefined;
  return link == null
    ? { link, reason: t('timeseries.charts.pinTooLong') }
    : { link, reason: undefined };
});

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
