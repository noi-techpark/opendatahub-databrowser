<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <MapView
    ref="map"
    :selected="selection.mapKey.value"
    :layers="shown"
    :center="binding.initial.center ?? southTyrol"
    :zoom="binding.initial.zoom ?? southTyrolZoom"
    :feature-style="liveStyle"
    :show-list="false"
    :labels="labels"
    data-test="home-map"
    @update:selected="onSelected"
    @select="(event) => selection.pickFeature(event.feature)"
    @state="binding.onState"
    @ready="binding.onReady"
    @error="onError"
  >
    <template #toolbar>
      <HomeFilters
        v-if="hasTiles"
        v-model="filter"
        :layers="home.drawn.value.layers"
        :phone="phone"
        @apply="onApply"
      />
      <!-- The live region is there before its text, or a screen reader may not read it -->
      <div role="status" class="max-w-full">
        <p
          v-if="announceReady && selection.unavailable.value && openAction"
          class="pointer-events-auto flex max-w-full flex-wrap items-center gap-x-3 rounded-sm bg-hint-warning-secondary px-3 py-1.5 text-sm text-hint-warning"
          data-test="home-selection-unavailable"
        >
          {{ t('home.selection.unavailable') }}
          <InternalLink
            :to="openAction.location"
            class="min-h-9 content-center font-semibold"
          >
            {{ t(`home.selection.${openAction.label}`) }}
          </InternalLink>
          <button
            type="button"
            class="ml-auto flex size-9 items-center justify-center rounded-sm hover:bg-white/60"
            :aria-label="t('home.selection.clear')"
            data-test="home-selection-clear"
            @click="selection.clear"
          >
            <IconClose class="size-4" aria-hidden="true" />
          </button>
        </p>
      </div>
      <HomeLiveStatus
        v-if="liveStatus"
        v-model:paused="live.paused.value"
        v-bind="liveStatus"
        :size="live.size.value"
        :choice="policy.large"
        @dismiss="home.dismissNotice"
        @refresh="live.refresh"
        @choose="refresh = $event"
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
  LayerFilter,
  MapErrorEvent,
  MapLayerFeature,
  MapLayerSpec,
  Position,
} from '@odh/design-system/map';
import {
  mapUrlState,
  type MapFlyTarget,
} from '@odh/design-system/url-state/vue';
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import InternalLink from '@/components/link/InternalLink.vue';
import IconClose from '@/components/svg/IconClose.vue';
import { MapView } from '@/designSystem/map';
import { pickLocalized } from '../../catalog/localized';
import { provideLiveClock } from '../../live/liveClock';
import { livePolicy, pollInterval } from '../../live/liveFeed';
import { liveFeatureStyle } from '../../live/liveStyle';
import { useLiveFeed } from '../../live/useLiveFeed';
import { useStaleIds } from '../../live/useStale';
import { homeMapFields } from '../homeUrlState';
import { filteredLayers } from '../layers';
import { selectionActions } from '../selectionActions';
import type { Home } from '../useHome';
import { useDesignLabels } from '@/designSystem/designLabels';
import HomeFilters from './HomeFilters.vue';
import HomeLiveStatus from './HomeLiveStatus.vue';
import SelectionCard from './SelectionCard.vue';

const props = defineProps<{ home: Home; phone: boolean }>();

const southTyrol: Position = [11.35, 46.6];

const southTyrolZoom = 8;

const { t } = useI18n();

const labels = useDesignLabels('designSystem.map');

const selection = props.home.selection;

const binding = mapUrlState(props.home.url, { fields: homeMapFields });

const map = ref<MapFlyTarget | null>(null);
binding.follow(map);

// A pick arrives with `select`; the end of a selection is the map's own,
// except the clearing that follows a record it could not find
let notFound = false;

const onError = (event: MapErrorEvent) => {
  notFound = selection.onMapError(event);
};

const onSelected = (key: string | undefined) => {
  if (key !== undefined) return;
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
        props.home.distributions.data.value?.find(
          (d) => d.id === current.distributionId
        )
      ).open
    : undefined;
});

const filter = props.home.url.model('filter');

const applied = shallowRef<Record<string, LayerFilter>>({});

const pending = shallowRef<string[]>([]);

const onApply = (filters: Record<string, LayerFilter>, held: string[]) => {
  applied.value = filters;
  pending.value = held;
};

const refresh = props.home.url.model('refresh');

const policy = computed(() =>
  livePolicy(pollInterval, props.phone, refresh.value)
);

const live = useLiveFeed(
  computed(() => props.home.drawn.value.live),
  { policy: () => policy.value }
);

const clock = provideLiveClock();

// A new style function only when a vehicle crosses the stale limit, so the
// map redraws its pins then and the layers stay as they are. Another layer
// may hold a feature with the same id, so only the live layer's count
const staleIds = useStaleIds(
  computed(() => live.features.value),
  ref(0),
  clock
);

const liveStyle = computed(() => {
  const stale = staleIds.value;
  return liveFeatureStyle({
    stale: ({ layerId, id }) =>
      layerId === props.home.drawn.value.live?.layerId && stale.has(id),
  });
});

const destinationOf = ({ properties }: MapLayerFeature) =>
  typeof properties.direction_name === 'string'
    ? properties.direction_name
    : undefined;

const liveLayer = computed(() =>
  props.home.drawn.value.layers.find(
    (layer) => layer.id === props.home.drawn.value.live?.layerId
  )
);

const hasTiles = computed(() =>
  props.home.drawn.value.layers.some((layer) => layer.source?.type === 'tiles')
);

const shown = computed<MapLayerSpec[]>(() => [
  ...filteredLayers(
    props.home.drawn.value.layers.map((layer) =>
      layer === liveLayer.value && layer.source?.type === 'live'
        ? {
            ...layer,
            source: { ...layer.source, features: live.features.value },
          }
        : layer
    ),
    filter.value,
    applied.value,
    pending.value
  ),
  ...(selection.pinLayer.value ? [selection.pinLayer.value] : []),
]);

const titleOf = (id: string) => {
  const distribution = props.home.distributions.data.value?.find(
    (d) => d.id === id
  );
  return distribution
    ? (pickLocalized(distribution.title, props.home.language.value) ??
        distribution.id)
    : id;
};

const liveStatus = computed(() => {
  const notice = props.home.liveNotice.value;
  return (
    liveLayer.value && {
      title: liveLayer.value.title,
      status: live.status.value,
      updatedAt: live.updatedAt.value,
      notice:
        notice && 'replaced' in notice
          ? { replaced: titleOf(notice.replaced) }
          : notice,
    }
  );
});
</script>
