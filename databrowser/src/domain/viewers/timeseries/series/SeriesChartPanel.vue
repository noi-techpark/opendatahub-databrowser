<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Chart tab of a series page: the history chart and, for a JSON
series, the table of leaves to draw -->
<template>
  <ContentAlignmentX class="pb-4">
    <div
      class="rounded-sm border border-gray-300 bg-white p-3 md:p-4"
      data-tour="series-chart"
    >
      <p
        v-if="info.kind === 'json' && leaves.length === 0"
        class="text-sm text-gray-700"
        data-test="series-pick-leaves"
      >
        {{ t('viewers.timeseries.page.pickLeaves') }}
      </p>
      <SeriesChart
        v-else-if="range != null"
        v-bind="chartText"
        :series="chart.series"
        :range="range"
        :now="info.forecast ? now : undefined"
        :loading="chart.loading"
        :error="chart.error"
        :gaps="defaultGaps"
      />
    </div>
  </ContentAlignmentX>

  <section v-if="info.kind === 'json' && summary != null" class="pb-4">
    <ContentAlignmentX>
      <h3 class="font-semibold">{{ t('viewers.timeseries.page.leaves') }}</h3>
      <p class="mb-2 text-sm text-gray-700">
        {{ t('viewers.timeseries.page.leavesHint') }}
      </p>
    </ContentAlignmentX>
    <SeriesTable
      mode="leaves"
      :series="[summary]"
      :selected="leaves"
      :record-location="recordLocation"
      @update:selected="emit('update:leaves', $event)"
    />
  </section>
</template>

<script setup lang="ts">
import { SeriesChart } from 'opendatahub-vue-design';
import type { ChartSeries } from 'opendatahub-vue-design';
import { useI18n } from 'vue-i18n';
import { useSeriesChartText } from '@/components/chart/useSeriesChartText';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import type { RecordLocation } from '../../../datasets/ui/tableView/types';
import { defaultGaps } from '../../../timeseries/chartGaps';
import type { TimeRange } from '../../../timeseries/ranges';
import type { SeriesInfo } from '../../../timeseries/seriesInfo';
import type { SeriesSummary } from '../../../timeseries/rows';
import SeriesTable from './SeriesTable.vue';

defineProps<{
  info: SeriesInfo;
  summary?: SeriesSummary;
  chart: { series: ChartSeries[]; loading: boolean; error?: string };
  range?: TimeRange;
  now: number;
  // The ticked leaves of a JSON series, by series key
  leaves: string[];
  recordLocation?: RecordLocation;
}>();

const emit = defineEmits<{ 'update:leaves': [keys: string[]] }>();

const { t } = useI18n();
const chartText = useSeriesChartText();
</script>
