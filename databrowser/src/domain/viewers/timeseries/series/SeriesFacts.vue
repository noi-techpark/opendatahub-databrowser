<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The heading of a series page and the facts of its latest value -->
<template>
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
  <p v-if="error != null" role="alert" class="text-sm text-hint-error">
    {{ t(`timeseries.errors.${errorReason(error)}`) }}
  </p>
  <div class="flex flex-col gap-1 text-sm" data-test="series-facts">
    <SubCategoryItem
      :title="t('viewers.timeseries.columns.station')"
      :reference-info="stationReference"
      class="max-w-2xl"
      data-test="series-station"
    >
      <b class="font-semibold">{{ stationLabel }}</b>
      <span class="text-gray-700">
        · {{ info.ref.stype }} {{ info.ref.scode }}</span
      >
    </SubCategoryItem>
    <dl
      class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 md:grid-cols-[auto_1fr_auto_1fr]"
    >
      <dt class="text-gray-700">{{ t('viewers.timeseries.page.dataType') }}</dt>
      <dd class="font-mono">{{ info.ref.tname }}</dd>
      <dt class="text-gray-700">
        {{ t('viewers.timeseries.columns.period') }}
      </dt>
      <dd>
        {{
          t('timeseries.charts.every', { period: periodText(info.ref.mperiod) })
        }}
      </dd>
      <dt class="text-gray-700">{{ t('viewers.timeseries.page.kind') }}</dt>
      <dd>
        {{
          info.kind == null ? '–' : t(`viewers.timeseries.kinds.${info.kind}`)
        }}
      </dd>
      <dt class="text-gray-700">{{ t('viewers.timeseries.page.latest') }}</dt>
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
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';
import { formatDateTime } from '@/components/utils/dateTime';
import SubCategoryItem from '../../../datasets/ui/category/SubCategoryItem.vue';
import { internalReference } from '../../../datasets/ui/common/generatedDetail';
import type { SeriesInfo } from '../../../timeseries/seriesInfo';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import SeriesValue from '../../../timeseries/ui/SeriesValue.vue';
import { usePeriodText } from '../../../timeseries/ui/usePeriodText';

// The station is a reference to its record once its address is known
const props = defineProps<{
  info: SeriesInfo;
  error?: unknown;
  stationUrl?: string;
}>();

const { t } = useI18n();
const periodText = usePeriodText();

const stationLabel = computed(
  () => props.info.stationName ?? props.info.ref.scode
);

const stationReference = computed(() =>
  props.stationUrl == null
    ? undefined
    : internalReference(stationLabel.value, props.stationUrl)
);

const validTime = computed(() =>
  props.info.validTime == null ? '–' : formatDateTime(props.info.validTime)
);
</script>
