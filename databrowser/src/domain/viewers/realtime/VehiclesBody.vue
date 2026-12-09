<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The vehicles of a realtime feed, GTFS-RT or SIRI: a list beside a map,
one of them on a phone -->
<template>
  <RealtimeListFrame
    :page="page"
    :chips="rows.chips.value"
    @clear="rows.clearChip"
  >
    <template #mode>
      <ListMapSwitch
        :mode="state.mode"
        @update:mode="url.set({ mode: $event })"
      />
    </template>
    <div
      class="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row"
      data-test="vehicles-view"
      data-tour="vehicles-view"
    >
      <div
        ref="vehicleList"
        class="scroll-panel min-h-0 min-w-0 flex-col md:flex md:w-[46%] md:border-r md:border-gray-300"
        :class="state.mode === 'list' ? 'flex flex-1' : 'hidden'"
      >
        <TableContent
          :rows="records"
          :cols="cols"
          :show-detail="true"
          :record-location="recordLocation"
          :selected-record-id="selected ?? null"
          @select="select"
        >
          <template #empty>
            <p class="py-4 text-sm text-gray-700" data-test="no-match">
              {{ t('viewers.realtime.noMatch', { noun, count }) }}
            </p>
          </template>
        </TableContent>
      </div>
      <div
        class="relative min-h-[60vh] min-w-0 flex-1 md:block md:min-h-0"
        :class="state.mode === 'map' ? 'block' : 'hidden'"
      >
        <LiveMap :layers="mapLayers" :url="url" :feature-style="vehicleStyle" />
      </div>
    </div>
    <template #filters>
      <VehicleFilters
        :url="url"
        :route-term="routeTerm"
        :routes="rows.routes.value"
      />
    </template>
  </RealtimeListFrame>
</template>

<script setup lang="ts">
import type { MapLayerSpec } from 'opendatahub-vue-design/map';
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import { calloutMinZoom, liveFeatureStyle } from '../../live/liveStyle';
import { useStaleIds } from '../../live/useStale';
import ListMapSwitch from '../../live/ui/ListMapSwitch.vue';
import LiveMap from '../../live/ui/LiveMap.vue';
import { provideBodyHeader } from '@/domain/datasets/ui/header/bodyHeader';
import { vehicleColumns } from './columns';
import type { RealtimeBodyProps } from './format';
import RealtimeListFrame from './RealtimeListFrame.vue';
import { useRealtimeListPage } from './useRealtimeListPage';
import { useVehicleRows } from './useVehicleRows';
import VehicleFilters from './VehicleFilters.vue';

const props = defineProps<RealtimeBodyProps>();

const { t } = useI18n();

const page = useRealtimeListPage('vehicles', props.format);
const {
  url,
  state,
  feed,
  format,
  live,
  clock,
  noun,
  count,
  routeTerm,
  recordLocation,
} = page;

const rows = useVehicleRows(feed, url, live.updatedAt);

provideBodyHeader({ activeFilters: computed(() => rows.chips.value.length) });

const cols = computed(() =>
  vehicleColumns(
    t,
    format.value.terms,
    (feed.value?.vehicles ?? []).some((v) => v.delay != null)
  )
);

const records = computed(() =>
  computeRecordRows(cols.value, rows.rows.value, (v) => v.id)
);

const selected = computed(() =>
  state.value.sel?.layer === 'vehicles' ? state.value.sel.id : undefined
);

const select = (id: string) =>
  url.set({
    sel: id === selected.value ? undefined : { layer: 'vehicles', id },
  });

const vehicleList = useTemplateRef<HTMLElement>('vehicleList');

// A pin chosen on the map brings its row into view
watch(selected, async (id) => {
  const index = records.value.findIndex((row) => row.recordId === id);
  if (index < 0) return;
  await nextTick();
  vehicleList.value
    ?.querySelectorAll('tbody tr')
    [index]?.scrollIntoView({ block: 'nearest' });
});

const shownIds = computed(() => new Set(rows.rows.value.map((v) => v.id)));

const mapLayers = computed<MapLayerSpec[]>(() => [
  {
    id: 'vehicles',
    title: t('viewers.realtime.tabs.vehicles'),
    color: 'map-kind-2',
    source: {
      type: 'live',
      marker: 'callout',
      calloutMinZoom,
      features: (feed.value?.features ?? []).filter((f) =>
        shownIds.value.has(f.id)
      ),
    },
  },
]);

// A new style function only when a vehicle crosses the stale limit, so the
// map redraws its pins then and layers and rows stay as they are
const staleIds = useStaleIds(
  computed(() => feed.value?.features ?? []),
  rows.offset,
  clock
);
const vehicleStyle = computed(() => {
  const stale = staleIds.value;
  return liveFeatureStyle({ stale: (feature) => stale.has(feature.id) });
});
</script>
