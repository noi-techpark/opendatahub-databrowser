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
    :record-location="recordLocation"
  />
</template>

<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue';
import { computeCatalogRecordLocation } from '../../../catalog/catalogLocation';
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

// Each row opens its series page in the series distribution that holds the
// station, the one "Show in charts" reads; none until it is found
const holderId = ref<string>();
watch(
  () => props.stationCode,
  (scode, _, onCleanup) => {
    holderId.value = undefined;
    if (scode == null) return;
    let current = true;
    onCleanup(() => (current = false));
    source.holder(scode).then(
      (id) => current && (holderId.value = id),
      () => undefined
    );
  },
  { immediate: true }
);

const recordLocation = computed(() => {
  const id = holderId.value;
  return id == null
    ? undefined
    : (key: string) => computeCatalogRecordLocation(id, key);
});
</script>
