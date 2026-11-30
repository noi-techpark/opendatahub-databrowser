<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One vehicle of a realtime feed, its fields and its position on a map,
both read again with every read of the feed -->
<template>
  <RealtimeRecordFrame :page="page" :record="vehicle" :tree="entity">
    <VehicleRecord
      v-if="vehicle != null"
      :vehicle="vehicle"
      :entity="entity"
      :terms="format.terms"
      :url="url"
      :layers="mapLayers"
      :feature-style="vehicleStyle"
    />
  </RealtimeRecordFrame>
</template>

<script setup lang="ts">
import type { MapLayerSpec } from 'opendatahub-vue-design/map';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { calloutMinZoom, liveFeatureStyle } from '../../live/liveStyle';
import { useStaleIds } from '../../live/useStale';
import type { RealtimeBodyProps } from './format';
import RealtimeRecordFrame from './RealtimeRecordFrame.vue';
import { useFeedOffset } from './useRealtimeLines';
import { useRealtimeRecordPage } from './useRealtimeRecordPage';
import VehicleRecord from './VehicleRecord.vue';

const props = defineProps<RealtimeBodyProps>();

const { t } = useI18n();

const page = useRealtimeRecordPage('vehicles', props.format);
const { feed, format, recordId, url, live, clock } = page;

const vehicle = computed(() =>
  feed.value?.vehicles.find((candidate) => candidate.id === recordId.value)
);

const feature = computed(() =>
  feed.value?.features.find((candidate) => candidate.id === recordId.value)
);

const entity = computed(() =>
  feed.value == null || recordId.value == null
    ? undefined
    : format.value.vehicleEntity(feed.value.tree, recordId.value)
);

const mapLayers = computed<MapLayerSpec[]>(() => [
  {
    id: 'vehicles',
    title: t('viewers.realtime.tabs.vehicles'),
    color: 'map-kind-2',
    source: {
      type: 'live',
      marker: 'callout',
      calloutMinZoom,
      features: feature.value == null ? [] : [feature.value],
    },
  },
]);

const staleIds = useStaleIds(
  computed(() => (feature.value == null ? [] : [feature.value])),
  useFeedOffset(feed, live.updatedAt),
  clock
);
const vehicleStyle = computed(() => {
  const stale = staleIds.value;
  return liveFeatureStyle({ stale: (candidate) => stale.has(candidate.id) });
});
</script>
