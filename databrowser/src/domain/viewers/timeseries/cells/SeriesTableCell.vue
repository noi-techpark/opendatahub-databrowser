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
    />
  </div>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import { useStationLatest } from '../../../timeseries/useTimeseries';
import SeriesTable from '../series/SeriesTable.vue';
import { useSeriesSource } from '../useSeriesSource';
import { useSeriesTableUrl } from '../series/useSeriesTableUrl';

// The record's own data is cut at 200 rows by the API, so the station's
// series are read on their own, every one of them, within the scope of the
// distribution on the page
const props = withDefaults(
  defineProps<{ stationType?: string; stationCode?: string }>(),
  { stationType: undefined, stationCode: undefined }
);

const { t } = useI18n();

const source = useSeriesSource();
const scope = computed(() =>
  source.scope.value?.stype === props.stationType
    ? source.scope.value
    : undefined
);

const { data, error, isPending } = useStationLatest(
  scope,
  toRef(props, 'stationCode')
);

const { selected, expanded } = useSeriesTableUrl();
</script>
