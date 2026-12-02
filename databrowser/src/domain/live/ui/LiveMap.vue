<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The design system's map bound to the page address: layers, view and
selection are `layers`, `map` and `sel`, so a shared link opens the same
map with the same feature chosen -->
<template>
  <MapView
    ref="mapRef"
    v-model:selected="selected"
    v-model:visible="visible"
    class="h-full w-full"
    :layers="layers"
    :center="initial.center ?? defaultView.center"
    :zoom="initial.zoom ?? defaultView.zoom"
    :fit="initial.center == null"
    :bounds="initial.center == null ? (frame ?? area) : undefined"
    :feature-style="featureStyle"
    :show-list="false"
    :labels="labels"
    :locale="locale"
    center-on-select
    @state="onState"
    @ready="onReady"
    @error="onError"
  />
</template>

<script setup lang="ts">
import type {
  Bbox,
  MapFeatureStyle,
  MapLayerFeature,
  MapLayerSpec,
  Position,
} from 'opendatahub-vue-design/map';
import type { MapUrlSource } from 'opendatahub-vue-design/url-state/vue';
import { mapUrlState } from 'opendatahub-vue-design/url-state/vue';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { mapDefaultCoordinates, mapDefaultZoom } from '@/components/map/consts';
import { MapView } from '@/designSystem/map';
import { useDesignLabels } from '@/designSystem/designLabels';

const props = withDefaults(
  defineProps<{
    layers: MapLayerSpec[];
    url: MapUrlSource<'layers', 'map', 'sel'>;
    featureStyle?: (feature: MapLayerFeature) => MapFeatureStyle | undefined;
    // Framed while the layers hold no position, as a feed that lists none
    area?: Bbox;
  }>(),
  { featureStyle: undefined, area: undefined }
);

// A map with neither positions nor an area opens on the app's default view,
// not on the whole world
const defaultView = {
  center: [mapDefaultCoordinates.lng, mapDefaultCoordinates.lat] as Position,
  zoom: mapDefaultZoom,
};

const labels = useDesignLabels('designSystem.map');
const { locale } = useI18n();

const { initial, selected, visible, onState, onReady, onError, follow } =
  mapUrlState(props.url, {
    fields: { layers: 'layers', view: 'map', selection: 'sel' },
    allLayers: () => props.layers.map((layer) => layer.id),
    fit: true,
  });

// The map does not fit live layers: the first positions frame it once, and
// later reads never move a map the person may have panned
const frame = ref<Bbox>();
watch(
  () => props.layers,
  (layers) => {
    if (frame.value != null) return;
    // A loop, not Math.min(...points): a large feed would pass the
    // engine's limit on arguments
    let bounds: Bbox | undefined;
    for (const layer of layers) {
      if (layer.source == null || !('features' in layer.source)) continue;
      for (const { geometry } of layer.source.features) {
        if (geometry.type !== 'Point') continue;
        const [lon, lat] = geometry.coordinates as number[];
        bounds =
          bounds == null
            ? [lon, lat, lon, lat]
            : [
                Math.min(bounds[0], lon),
                Math.min(bounds[1], lat),
                Math.max(bounds[2], lon),
                Math.max(bounds[3], lat),
              ];
      }
    }
    frame.value = bounds;
  },
  { immediate: true }
);

const mapRef = ref<InstanceType<typeof MapView> | null>(null);
follow(mapRef);
</script>
