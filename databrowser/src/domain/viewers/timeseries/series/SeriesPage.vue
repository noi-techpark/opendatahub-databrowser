<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <ContentDivider />
  <nav class="bg-gray-50 text-sm" data-test="series-page-navigation">
    <div class="overflow-x-auto whitespace-nowrap">
      <ContentAlignmentX class="flex items-center">
        <ButtonLink
          variant="ghost"
          size="xs"
          class="mr-2 flex h-6 items-center bg-white px-3 py-1 md:mr-9"
          :to="listLocation"
          data-test="series-list-link"
        >
          <IconStrokedArrowDown
            class="mr-1 -ml-1 size-5 rotate-90 stroke-current"
          />
          {{ t('viewers.timeseries.page.back') }}
        </ButtonLink>
        <TabLink
          :label="t('viewers.timeseries.page.chart')"
          :to="tabLocation('chart')"
          :active="state.tab === 'chart'"
          data-test="series-tab-chart"
        />
        <TabLink
          :label="t('viewers.timeseries.page.json')"
          :to="tabLocation('json')"
          :active="state.tab === 'json'"
          data-test="series-tab-json"
        />
        <ButtonCustom
          :size="Size.xs"
          class="ml-auto flex h-6 shrink-0 items-center px-3 py-1"
          :disabled="toChart.length === 0"
          data-test="series-page-add-to-chart"
          @click="router.push(chartsLocation(toChart))"
        >
          {{ t('viewers.timeseries.series.addToChart') }}
        </ButtonCustom>
      </ContentAlignmentX>
    </div>
  </nav>
  <ContentDivider />

  <div class="flex flex-1 overflow-y-auto">
    <div class="flex min-w-0 flex-1 flex-col" data-test="series-page">
      <ContentAlignmentX class="flex flex-col gap-3 py-4">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-lg font-semibold">{{ info.label }}</h2>
          <TagCustom
            v-if="info.forecast"
            :text="t('viewers.timeseries.series.forecast')"
            type="blue"
            size="xs"
          />
          <TagCustom
            v-if="info.stationActive != null"
            :text="
              info.stationActive
                ? t('viewers.timeseries.series.active')
                : t('viewers.timeseries.series.inactive')
            "
            :type="info.stationActive ? 'green' : 'white'"
            size="xs"
            has-dot
          />
        </div>
        <p
          v-if="summaryError != null"
          role="alert"
          class="text-sm text-hint-error"
        >
          {{ t(`timeseries.errors.${errorReason(summaryError)}`) }}
        </p>
        <dl
          class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm md:grid-cols-[auto_1fr_auto_1fr]"
          data-test="series-facts"
        >
          <dt class="text-gray-700">
            {{ t('viewers.timeseries.columns.station') }}
          </dt>
          <dd>
            <b class="font-semibold">{{
              info.stationName ?? info.ref.scode
            }}</b>
            <span class="text-gray-700">
              · {{ info.ref.stype }} {{ info.ref.scode }}</span
            >
          </dd>
          <dt class="text-gray-700">
            {{ t('viewers.timeseries.page.dataType') }}
          </dt>
          <dd class="font-mono">{{ info.ref.tname }}</dd>
          <dt class="text-gray-700">
            {{ t('viewers.timeseries.columns.period') }}
          </dt>
          <dd>
            {{
              t('timeseries.charts.every', {
                period: periodText(info.ref.mperiod),
              })
            }}
          </dd>
          <dt class="text-gray-700">{{ t('viewers.timeseries.page.kind') }}</dt>
          <dd>
            {{
              info.kind == null
                ? '–'
                : t(`viewers.timeseries.kinds.${info.kind}`)
            }}
          </dd>
          <dt class="text-gray-700">
            {{ t('viewers.timeseries.page.latest') }}
          </dt>
          <dd>
            <SeriesValue
              :value="info.value"
              :kind="info.kind"
              :unit="info.unit"
              with-unit
            />
          </dd>
          <dt class="text-gray-700">
            {{ t('viewers.timeseries.columns.validTime') }}
          </dt>
          <dd>{{ validTime }}</dd>
        </dl>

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

      <template v-if="state.tab === 'chart'">
        <ContentAlignmentX class="pb-4">
          <div class="rounded-sm border border-gray-300 bg-white p-3 md:p-4">
            <p
              v-if="info.kind === 'json' && state.leaves.length === 0"
              class="text-sm text-gray-700"
              data-test="series-pick-leaves"
            >
              {{ t('viewers.timeseries.page.pickLeaves') }}
            </p>
            <TimeseriesChart
              v-else-if="range != null"
              :series="chart.series"
              :range="range"
              :now="info.forecast ? now : undefined"
              :loading="chart.loading"
              :error="chart.error"
            />
          </div>
        </ContentAlignmentX>

        <section v-if="info.kind === 'json' && summary != null" class="pb-4">
          <ContentAlignmentX>
            <h3 class="font-semibold">
              {{ t('viewers.timeseries.page.leaves') }}
            </h3>
            <p class="mb-2 text-sm text-gray-700">
              {{ t('viewers.timeseries.page.leavesHint') }}
            </p>
          </ContentAlignmentX>
          <SeriesTable
            mode="leaves"
            :series="[summary]"
            :selected="state.leaves"
            :record-location="recordLocation"
            @update:selected="write({ leaves: $event }, true)"
          />
        </section>
      </template>

      <ContentAlignmentX
        v-else
        class="flex flex-col gap-3 pb-4"
        data-test="series-json"
      >
        <h3 class="font-semibold">
          {{ t('viewers.timeseries.page.request') }}
        </h3>
        <code
          class="block rounded-sm bg-gray-50 p-3 font-mono text-sm break-all"
          data-test="series-request"
          >GET {{ requestUrl }}</code
        >
        <div class="flex gap-2">
          <ButtonCustom
            :size="Size.xs"
            class="px-3 py-1.5"
            :disabled="requestUrl == null"
            @click="requestUrl && copy(requestUrl)"
          >
            {{
              copied
                ? t('viewers.timeseries.page.copied')
                : t('viewers.timeseries.page.copy')
            }}
          </ButtonCustom>
          <ButtonExternalLink
            v-if="requestUrl != null"
            :href="requestUrl"
            variant="ghost"
            size="xs"
            class="px-3 py-1.5"
          >
            {{ t('viewers.timeseries.page.open') }}
          </ButtonExternalLink>
        </div>
        <h3 class="font-semibold">
          {{ t('viewers.timeseries.page.response') }}
          <span v-if="page.data.value" class="font-normal text-gray-700">
            ·
            {{
              t('viewers.timeseries.page.rows', {
                count: page.data.value.data.length,
              })
            }}
          </span>
        </h3>
        <p
          v-if="page.error.value != null"
          role="alert"
          class="text-sm text-hint-error"
        >
          {{ t(`timeseries.errors.${errorReason(page.error.value)}`) }}
        </p>
        <p
          v-else-if="page.isPending.value"
          role="status"
          class="text-sm text-gray-700"
        >
          {{ t('components.chart.loading') }}
        </p>
        <pre
          v-else
          class="max-h-[60vh] overflow-auto rounded-sm border border-gray-300 bg-white p-3 font-mono text-xs"
          data-test="series-response"
          >{{ response }}</pre>
      </ContentAlignmentX>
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
import { useClipboard } from '@vueuse/core';
import { format } from 'date-fns';
import { storeToRefs } from 'pinia';
import { computed, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import ButtonExternalLink from '@/components/button/ButtonExternalLink.vue';
import ButtonLink from '@/components/button/ButtonLink.vue';
import { Size } from '@/components/button/types';
import TimeseriesChart from '@/components/chart/TimeseriesChart.vue';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import ContentDivider from '@/components/content/ContentDivider.vue';
import IconDownload from '@/components/svg/IconDownload.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';
import TabLink from '@/components/tab/TabLink.vue';
import TagCustom from '@/components/tag/TagCustom.vue';
import { DEFAULT_DATE_TIME_FORMAT } from '@/config/utils';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from '../../../catalog/catalogLocation';
import { useTableViewRouteQueryStore } from '../../../datasets/ui/tableView/tableViewRouteQueryStore';
import ExportDatasetsToolBoxPanel from '../../../datasets/ui/toolBox/export/ExportDatasetsToolBoxPanel.vue';
import ToolBox from '../../../datasets/ui/toolBox/ToolBox.vue';
import ToolBoxSection from '../../../datasets/ui/toolBox/ToolBoxSection.vue';
import { ToolBoxSectionKey } from '../../../datasets/ui/toolBox/types';
import { chartsLocation } from '../../../timeseries/chartsRoute';
import { seriesInfo, toPlaced } from '../../../timeseries/seriesInfo';
import { usePeriodText } from '../../../timeseries/ui/usePeriodText';
import { parseSeriesKey, SeriesRef } from '../../../timeseries/seriesKey';
import { SeriesScope } from '../../../timeseries/seriesScope';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import RangePicker from '../../../timeseries/ui/RangePicker.vue';
import SeriesValue from '../../../timeseries/ui/SeriesValue.vue';
import { provideBodyHeader } from '../../shell/bodyHeader';
import SeriesTable from './SeriesTable.vue';
import { SeriesPageState } from '../urlState';
import { useSeriesPage } from './useSeriesPage';

const props = defineProps<{ seriesRef: SeriesRef; scope: SeriesScope }>();

const { t } = useI18n();
const periodText = usePeriodText();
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

const { distributionId } = storeToRefs(useCatalogContextStore());
const { routeQuery } = storeToRefs(useTableViewRouteQueryStore());
const listLocation = computed(() =>
  distributionId.value == null
    ? undefined
    : computeCatalogTableLocation(distributionId.value, routeQuery.value)
);
const recordLocation = computed(() => {
  const id = distributionId.value;
  return id == null
    ? undefined
    : (key: string) => computeCatalogRecordLocation(id, key);
});

const tabLocation = (tab: SeriesPageState['tab']) => {
  const query = { ...router.currentRoute.value.query };
  delete query.tab;
  return { query: tab === 'json' ? { ...query, tab } : query };
};

// A series of this distribution; a JSON one goes to the charts by its
// ticked leaves
const toChart = computed(() => {
  const id = distributionId.value;
  if (id == null) return [];
  const infos =
    info.value.kind !== 'json'
      ? [info.value]
      : state.value.leaves.flatMap((key) => {
          const ref = parseSeriesKey(key);
          return ref == null ? [] : [seriesInfo(ref, summary.value)];
        });
  return infos.flatMap((i) => toPlaced(i, id) ?? []);
});

const validTime = computed(() =>
  info.value.validTime == null
    ? '–'
    : format(info.value.validTime, DEFAULT_DATE_TIME_FORMAT)
);

const response = computed(() =>
  page.data.value == null ? '' : JSON.stringify(page.data.value, null, 2)
);

const { copy, copied } = useClipboard();
</script>
