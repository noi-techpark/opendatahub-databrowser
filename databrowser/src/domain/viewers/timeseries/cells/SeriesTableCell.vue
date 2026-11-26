<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex flex-col" data-test="series-table-cell">
    <p
      v-if="error != null"
      role="alert"
      class="bg-hint-error-secondary px-3 py-2 text-sm text-hint-error"
    >
      {{ t(`timeseries.errors.${errorReason(error)}`) }}
    </p>
    <SeriesTable
      v-else
      v-model:selected="selected"
      v-model:expanded="expanded"
      :series="data ?? []"
      :loading="isPending"
      :record-location="recordLocation"
    />
  </div>
</template>

<script setup lang="ts">
import { toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import { useStationLatest } from '../../../timeseries/useTimeseries';
import SeriesTable from '../series/SeriesTable.vue';
import { useSeriesRecordLocation } from '../series/seriesTableContext';
import { useSeriesTableUrl } from '../series/useSeriesTableUrl';

// The record's own data is cut at 200 rows by the API, so the station's
// series are read on their own, every one of them
const props = withDefaults(
  defineProps<{ stationType?: string; stationCode?: string }>(),
  { stationType: undefined, stationCode: undefined }
);

const { t } = useI18n();

const { data, error, isPending } = useStationLatest(
  toRef(props, 'stationType'),
  toRef(props, 'stationCode')
);

const { selected, expanded } = useSeriesTableUrl();
const recordLocation = useSeriesRecordLocation();
</script>
