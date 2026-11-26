<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <AppLayout :show-app-footer="false">
    <main class="relative min-h-0 flex-1" data-test="home-preview">
      <MapView
        v-model:selected="selected"
        :layers="layers"
        :center="southTyrol"
        :zoom="8"
        :feature-style="liveStyle"
        @select="onSelect"
        @clear="lastSelect = undefined"
      />
      <p
        v-if="lastSelect"
        class="absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-sm bg-white px-3 py-1 text-sm shadow"
        data-test="home-preview-selected"
      >
        {{ lastSelect.layer?.title }}: {{ lastSelect.feature.title }}
      </p>
    </main>
  </AppLayout>
</template>

<script setup lang="ts">
import type {
  MapFeatureInput,
  MapLayerFeature,
  MapLayerSpec,
  MapSelectEvent,
  Position,
} from '@odh/design-system/map';
import { computed, ref, shallowRef } from 'vue';
import { MapView } from '@/designSystem/map';
import { previewLayer } from '@/domain/catalog/previewLayer';
import { useDistribution } from '@/domain/catalog/useCatalog';
import AppLayout from '@/layouts/AppLayout.vue';

const southTyrol: Position = [11.35, 46.6];

const { data: parking } = useDistribution('parking-stations.inventory');

// Stand-in for a realtime feed: the page replaces the array on every update
const vehicles = shallowRef<MapFeatureInput[]>([
  {
    id: 'bus-201',
    title: 'Bus 201',
    geometry: { type: 'Point', coordinates: [11.3548, 46.4983] },
    properties: { bearing: 45 },
  },
  {
    id: 'bus-110',
    title: 'Bus 110',
    geometry: { type: 'Point', coordinates: [11.1623, 46.6713] },
    properties: { bearing: 200 },
  },
]);

const layers = computed<MapLayerSpec[]>(() => {
  const parkingLayer = parking.value
    ? previewLayer(parking.value, {
        title: 'Parking stations',
        color: 'map-kind-1',
        initial: 'P',
      })
    : undefined;
  return [
    ...(parkingLayer ? [parkingLayer] : []),
    {
      id: 'vehicles',
      title: 'Vehicles',
      color: 'map-kind-2',
      initial: 'B',
      source: { type: 'live', features: vehicles.value },
    },
  ];
});

const liveStyle = (feature: MapLayerFeature) =>
  feature.layerId === 'vehicles'
    ? { label: feature.title, bearing: Number(feature.properties.bearing) }
    : undefined;

const selected = ref<string>();
const lastSelect = shallowRef<MapSelectEvent>();

const onSelect = (event: MapSelectEvent) => {
  lastSelect.value = event;
};
</script>
