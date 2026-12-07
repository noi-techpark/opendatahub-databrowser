<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <MapView
    ref="map"
    :selected="selection.mapKey.value"
    :layers="layers.shown.value"
    :center="binding.initial.center ?? southTyrol"
    :zoom="binding.initial.zoom ?? southTyrolZoom"
    :feature-style="live.liveStyle.value"
    :show-list="false"
    :labels="labels"
    :locale="locale"
    data-test="home-map"
    @update:selected="onSelected"
    @select="(event) => selection.pickFeature(event.feature)"
    @state="binding.onState"
    @ready="binding.onReady"
    @error="onError"
  >
    <template #toolbar>
      <HomeFilters
        v-if="layers.hasTiles.value"
        v-model="layers.filter.value"
        :layers="home.drawn.value.layers"
        :phone="phone"
        @apply="layers.onApply"
      />
      <HomeSelectionNotice
        :show="
          announceReady && selection.unavailable.value && openAction != null
        "
        :open="openAction"
        @clear="selection.clear"
      />
      <HomeLiveStatus
        v-if="live.liveStatus.value"
        v-model:paused="live.live.paused.value"
        v-bind="live.liveStatus.value"
        :size="live.live.size.value"
        :choice="live.policy.value.large"
        @dismiss="home.dismissNotice"
        @refresh="live.live.refresh"
        @choose="live.refresh.value = $event"
      />
    </template>
    <!-- The record as the map draws it names the place; a link alone holds only its id -->
    <template #detail="{ record }">
      <SelectionCard
        v-if="selection.current.value"
        :selection="{ ...selection.current.value, title: record.title }"
        :destination="destinationOf(record)"
      />
    </template>
    <template #empty>{{ t('home.map.empty') }}</template>
  </MapView>
</template>

<script setup lang="ts">
import type {
  MapErrorEvent,
  MapLayerFeature,
  Position,
} from 'opendatahub-vue-design/map';
import {
  mapUrlState,
  type MapFlyTarget,
} from 'opendatahub-vue-design/url-state/vue';
import { computed, nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { MapView } from '@/designSystem/map';
import { useDesignLabels } from '@/designSystem/designLabels';
import { homeMapFields } from '../homeUrlState';
import { selectionActions } from '../selectionActions';
import type { Home } from '../useHome';
import { useHomeMapLayers } from '../useHomeMapLayers';
import { useHomeMapLive } from '../useHomeMapLive';
import HomeFilters from './HomeFilters.vue';
import HomeLiveStatus from './HomeLiveStatus.vue';
import HomeSelectionNotice from './HomeSelectionNotice.vue';
import SelectionCard from './SelectionCard.vue';

const props = defineProps<{ home: Home; phone: boolean }>();

const southTyrol: Position = [11.35, 46.6];

const southTyrolZoom = 8;

const { t, locale } = useI18n();

const labels = useDesignLabels('designSystem.map');

const selection = props.home.selection;

const binding = mapUrlState(props.home.url, { fields: homeMapFields });

const map = ref<MapFlyTarget | null>(null);
binding.follow(map);

const live = useHomeMapLive(props.home, () => props.phone);
const layers = useHomeMapLayers(props.home, live);

// A pick arrives with `select` once the map has its key back; the end of a
// selection is the map's own, except the clearing that follows a record it
// could not find
let notFound = false;

const onError = (event: MapErrorEvent) => {
  notFound = selection.onMapError(event);
};

const onSelected = (key: string | undefined) => {
  if (key !== undefined) {
    selection.announce(key);
    return;
  }
  if (notFound) notFound = false;
  else selection.clear();
};

const announceReady = ref(false);

onMounted(() => nextTick(() => (announceReady.value = true)));

const openAction = computed(() => {
  const current = selection.current.value;
  return current
    ? selectionActions(
        current,
        props.home.catalogDatasets.data.value?.find(
          (d) => d.id === current.catalogDatasetId
        )
      ).open
    : undefined;
});

const destinationOf = ({ properties }: MapLayerFeature) =>
  typeof properties.direction_name === 'string'
    ? properties.direction_name
    : undefined;
</script>
