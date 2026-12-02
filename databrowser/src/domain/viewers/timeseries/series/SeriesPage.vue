<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <ContentDivider />
  <RecordSubBar
    :back="{ to: listLocation, label: t('viewers.timeseries.page.back') }"
    :tabs="tabs"
    data-test="series-page-navigation"
  >
    <template #actions>
      <!-- On a phone the sub-bar holds the action as its icon alone -->
      <ButtonCustom
        :size="Size.xs"
        class="flex h-6 shrink-0 items-center px-2 py-1 sm:px-3"
        :disabled="toChart.length === 0"
        :aria-label="t('viewers.timeseries.series.addToChart')"
        :title="t('viewers.timeseries.series.addToChart')"
        data-test="series-page-add-to-chart"
        @click="router.push(chartsLocation(toChart))"
      >
        <IconAdd class="size-4 sm:mr-1 sm:-ml-1" aria-hidden="true" />
        <span class="hidden sm:inline">{{
          t('viewers.timeseries.series.addToChart')
        }}</span>
      </ButtonCustom>
    </template>
  </RecordSubBar>
  <ContentDivider />

  <div class="scroll-panel flex flex-1" data-test="detail-panel">
    <div class="flex min-w-0 flex-1 flex-col" data-test="series-page">
      <ContentAlignmentX class="flex flex-col gap-3 py-4">
        <SeriesFacts
          :info="info"
          :error="summaryError"
          :station-url="stationUrl"
        />
        <RangePicker
          :selection="selection"
          :presets="presets"
          :range="resolvedRange"
          @update:selection="write({ range: $event })"
        />
        <p
          v-if="clamped"
          role="status"
          class="bg-hint-warning-secondary px-3 py-2 text-sm"
          data-test="series-clamped"
        >
          {{ t('timeseries.range.clamped') }}
        </p>
      </ContentAlignmentX>

      <SeriesChartPanel
        v-if="state.tab === 'chart'"
        :info="info"
        :summary="summary"
        :chart="chart"
        :range="range"
        :now="now"
        :leaves="state.leaves"
        :record-location="recordLocation"
        @update:leaves="write({ leaves: $event }, true)"
      />
      <SeriesRequestPanel v-else :request-url="requestUrl" :page="page" />
    </div>

    <ToolBox>
      <ToolBoxSection
        :sectionKey="ToolBoxSectionKey.EXPORTS"
        :title="t('datasets.toolBox.exportDatasets.panelName')"
        :iconComponent="IconDownload"
      >
        <ExportDatasetsToolBoxPanel :url="requestUrl" />
      </ToolBoxSection>
    </ToolBox>
  </div>
</template>

<script setup lang="ts">
import { toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import ContentDivider from '@/components/content/ContentDivider.vue';
import IconAdd from '@/components/svg/IconAdd.vue';
import IconDownload from '@/components/svg/IconDownload.vue';
import { provideBodyHeader } from '../../../datasets/ui/header/bodyHeader';
import RecordSubBar from '../../../datasets/ui/header/RecordSubBar.vue';
import ExportDatasetsToolBoxPanel from '../../../datasets/ui/toolBox/export/ExportDatasetsToolBoxPanel.vue';
import ToolBox from '../../../datasets/ui/toolBox/ToolBox.vue';
import ToolBoxSection from '../../../datasets/ui/toolBox/ToolBoxSection.vue';
import { ToolBoxSectionKey } from '../../../datasets/ui/toolBox/types';
import { chartsLocation } from '../../../timeseries/chartsRoute';
import { SeriesRef } from '../../../timeseries/seriesKey';
import { SeriesScope } from '../../../timeseries/seriesScope';
import RangePicker from '../../../timeseries/ui/RangePicker.vue';
import SeriesChartPanel from './SeriesChartPanel.vue';
import SeriesFacts from './SeriesFacts.vue';
import SeriesRequestPanel from './SeriesRequestPanel.vue';
import { useSeriesNavigation } from './useSeriesNavigation';
import { useSeriesPage } from './useSeriesPage';
import { useStationUrl } from './useStationUrl';

const props = defineProps<{ seriesRef: SeriesRef; scope: SeriesScope }>();

const { t } = useI18n();
const router = useRouter();

const {
  state,
  write,
  info,
  summary,
  summaryError,
  selection,
  presets,
  range,
  resolvedRange,
  clamped,
  now,
  chart,
  page,
  requestUrl,
} = useSeriesPage(toRef(props, 'seriesRef'), toRef(props, 'scope'));

provideBodyHeader({ exportUrl: requestUrl });

const { listLocation, recordLocation, tabs, toChart } = useSeriesNavigation(
  state,
  info,
  summary
);

const stationUrl = useStationUrl(toRef(props, 'seriesRef'));
</script>
