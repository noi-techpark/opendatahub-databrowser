<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <AppLayout>
    <div
      class="mx-auto flex w-full max-w-default flex-col gap-4 p-4"
      data-test="chart-preview"
    >
      <CardContainer tag-name="section">
        <h2 class="mb-2 font-semibold">Chart 1 · %</h2>
        <SeriesChart
          v-bind="chartText"
          :gaps="defaultGaps"
          :series="[occupancyIndustriale, occupancyCassa, occupancyLevel]"
          :range="last24h"
        />
      </CardContainer>

      <CardContainer tag-name="section">
        <h2 class="mb-2 font-semibold">Chart 2 · forecast and a JSON leaf</h2>
        <SeriesChart
          v-bind="chartText"
          :gaps="defaultGaps"
          :series="[forecastOccupancy, forecastLeaf]"
          :range="around24h"
          :now="NOW"
        />
      </CardContainer>

      <CardContainer tag-name="section">
        <h2 class="mb-2 font-semibold">Chart 3 · 16 series, 5 days</h2>
        <SeriesChart
          v-bind="chartText"
          :gaps="defaultGaps"
          :series="airQuality"
          :range="last5d"
        />
      </CardContainer>

      <div class="grid gap-4 md:grid-cols-3">
        <CardContainer tag-name="section">
          <h2 class="mb-2 font-semibold">Loading</h2>
          <SeriesChart
            v-bind="chartText"
            :gaps="defaultGaps"
            :series="[{ ...occupancyIndustriale, points: [] }]"
            :range="last24h"
            loading
          />
        </CardContainer>
        <CardContainer tag-name="section">
          <h2 class="mb-2 font-semibold">Error</h2>
          <SeriesChart
            v-bind="chartText"
            :gaps="defaultGaps"
            :series="[occupancyIndustriale]"
            :range="last24h"
            error="The API refused the request: more than 5 days at once."
          />
        </CardContainer>
        <CardContainer tag-name="section">
          <h2 class="mb-2 font-semibold">No values</h2>
          <SeriesChart
            v-bind="chartText"
            :gaps="defaultGaps"
            :series="[{ ...occupancyIndustriale, points: [] }]"
            :range="last24h"
          />
        </CardContainer>
      </div>

      <CardContainer tag-name="section">
        <h2 class="mb-2 font-semibold">Sparklines</h2>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-gray-300 text-left">
              <th class="py-1 pr-4 font-semibold">Code</th>
              <th class="py-1 pr-4 font-semibold">Name</th>
              <th class="w-40 py-1 font-semibold">Last 24 h</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in sparklineRows"
              :key="row.code"
              class="border-b border-gray-200"
            >
              <td class="py-1 pr-4">{{ row.code }}</td>
              <td class="py-1 pr-4">{{ row.name }}</td>
              <td class="w-40 py-1">
                <SeriesSparkline
                  v-bind="sparklineText"
                  :points="row.points"
                  :failed="row.failed"
                  :range="last24h"
                  :period="300"
                  :label="`Occupancy, ${row.name}`"
                  unit="%"
                  :gaps="defaultGaps"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </CardContainer>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import {
  provideChartCursor,
  SeriesChart,
  SeriesSparkline,
} from 'opendatahub-vue-design';
import { ref } from 'vue';
import CardContainer from '@/components/card/CardContainer.vue';
import { useSeriesChartText } from '@/components/chart/useSeriesChartText';
import { useSparklineText } from '@/components/chart/useSparklineText';
import { defaultGaps } from '@/domain/timeseries/chartGaps';
import AppLayout from '@/layouts/AppLayout.vue';
import {
  airQuality,
  around24h,
  forecastLeaf,
  forecastOccupancy,
  last24h,
  last5d,
  NOW,
  occupancyCassa,
  occupancyIndustriale,
  occupancyLevel,
  sparklineRows,
} from './chartPreviewFixtures';

const chartText = useSeriesChartText();
const sparklineText = useSparklineText();
provideChartCursor(ref(NOW - 9 * 3_600_000));
</script>
