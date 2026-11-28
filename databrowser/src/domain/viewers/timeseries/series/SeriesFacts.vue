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
  <dl
    class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm md:grid-cols-[auto_1fr_auto_1fr]"
    data-test="series-facts"
  >
    <dt class="text-gray-700">{{ t('viewers.timeseries.columns.station') }}</dt>
    <dd>
      <b class="font-semibold">{{ info.stationName ?? info.ref.scode }}</b>
      <span class="text-gray-700">
        · {{ info.ref.stype }} {{ info.ref.scode }}</span
      >
    </dd>
    <dt class="text-gray-700">{{ t('viewers.timeseries.page.dataType') }}</dt>
    <dd class="font-mono">{{ info.ref.tname }}</dd>
    <dt class="text-gray-700">{{ t('viewers.timeseries.columns.period') }}</dt>
    <dd>
      {{
        t('timeseries.charts.every', { period: periodText(info.ref.mperiod) })
      }}
    </dd>
    <dt class="text-gray-700">{{ t('viewers.timeseries.page.kind') }}</dt>
    <dd>
      {{ info.kind == null ? '–' : t(`viewers.timeseries.kinds.${info.kind}`) }}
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
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';
import { formatDateTime } from '@/components/utils/dateTime';
import type { SeriesInfo } from '../../../timeseries/seriesInfo';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import SeriesValue from '../../../timeseries/ui/SeriesValue.vue';
import { usePeriodText } from '../../../timeseries/ui/usePeriodText';

const props = defineProps<{ info: SeriesInfo; error?: unknown }>();

const { t } = useI18n();
const periodText = usePeriodText();

const validTime = computed(() =>
  props.info.validTime == null ? '–' : formatDateTime(props.info.validTime)
);
</script>
