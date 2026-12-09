<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One vehicle of the feed through the content detail, with its position on
the map beside it -->
<template>
  <div
    class="flex min-h-0 flex-1 flex-col md:flex-row"
    data-test="vehicle-record"
  >
    <GeneratedDetail
      class="min-w-0 md:w-[46%] md:border-r md:border-gray-300"
      :view="detail.view"
      :data="detail.data"
      data-test="vehicle-detail"
      data-tour="vehicle-detail"
    />
    <div class="relative min-h-[50vh] min-w-0 flex-1 md:min-h-0">
      <LiveMap :layers="layers" :url="url" :feature-style="featureStyle" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  MapFeatureStyle,
  MapLayerFeature,
  MapLayerSpec,
} from 'opendatahub-vue-design/map';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import GeneratedDetail from '../../datasets/ui/common/GeneratedDetail.vue';
import LiveMap from '../../live/ui/LiveMap.vue';
import type { RealtimeFormat } from './format';
import type { Vehicle } from './model';
import { useRealtimeText } from './realtimeText';
import type { RealtimeUrl } from './urlState';
import { vehicleDetail } from './vehicleDetail';

const props = defineProps<{
  vehicle: Vehicle;
  // The feed's own entity of the vehicle
  entity: unknown;
  terms: RealtimeFormat['terms'];
  url: RealtimeUrl;
  layers: MapLayerSpec[];
  featureStyle: (feature: MapLayerFeature) => MapFeatureStyle | undefined;
}>();

const { t } = useI18n();
const text = useRealtimeText();

const detail = computed(() =>
  vehicleDetail({
    t,
    term: (key) => t(`viewers.realtime.terms.${props.terms}.${key}`),
    text,
    vehicle: props.vehicle,
    entity: props.entity,
  })
);
</script>
