<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <SeriesTable
    v-model:selected="selected"
    v-model:expanded="expanded"
    :series="data ?? []"
    :loading="isPending"
    :error="error"
  />
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue';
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
