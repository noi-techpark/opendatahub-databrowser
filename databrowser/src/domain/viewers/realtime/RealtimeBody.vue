<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The list body of a realtime distribution, GTFS-RT or SIRI: one feed,
shown as the view its entity calls for, with its Feed view in the same
sub-bar -->
<template>
  <section
    class="flex min-h-0 flex-1 flex-col justify-start overflow-y-auto"
    data-test="realtime-body"
  >
    <LiveBar
      :tabs="tabs"
      :active="state.tab"
      :status="live.status.value"
      :reading="live.reading.value"
      :updated-at="live.updatedAt.value"
      :next-at="live.nextAt.value"
      :size="live.size.value"
      :choice="live.policy.value.large"
      :paused="state.pause"
      :summary="summary"
      @pause="url.set({ pause: $event })"
      @refresh="live.refresh"
      @choose="url.set({ refresh: $event })"
    >
      <template
        v-if="entity === 'vehicles' && state.tab === 'view' && ready"
        #mode
      >
        <ListMapSwitch
          :mode="state.mode"
          @update:mode="url.set({ mode: $event })"
        />
      </template>
    </LiveBar>

    <FeedPanel
      v-if="state.tab === 'feed'"
      :url="accessUrl"
      :facts="facts"
      :tree="feed?.tree"
      :root-name="formatName"
    >
      <LiveState
        v-if="!ready"
        :status="live.status.value"
        :url="accessUrl"
        :noun="noun"
        :format="formatName"
        :interval="live.policy.value.interval"
      />
    </FeedPanel>

    <LiveState
      v-else-if="!ready"
      :status="live.status.value"
      :url="accessUrl"
      :noun="noun"
      :format="formatName"
      :interval="live.policy.value.interval"
    />

    <template v-else>
      <p
        v-if="live.status.value.state === 'error'"
        role="alert"
        class="bg-hint-error-secondary px-4 py-2 text-sm"
        data-test="live-stale"
      >
        {{ t('live.state.stale', { at: text.time(live.updatedAt.value) }) }}
      </p>
      <FilterChips :chips="rows.chips.value" @clear="rows.clearChip" />
      <div class="flex min-h-0 flex-1 overflow-y-auto">
        <div
          v-if="entity === 'vehicles'"
          class="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row"
          data-test="vehicles-view"
        >
          <div
            ref="vehicleList"
            class="min-h-0 min-w-0 flex-col overflow-y-auto md:flex md:w-[46%] md:border-r md:border-gray-300"
            :class="state.mode === 'list' ? 'flex flex-1' : 'hidden'"
          >
            <TableContent
              :rows="vehicleRecords"
              :cols="vehicleCols"
              :show-detail="false"
              :selected-record-id="selectedVehicle ?? null"
              compact-links
              @select="selectVehicle"
            />
            <p
              v-if="vehicleRecords.length === 0"
              class="px-4 py-6 text-sm text-gray-700"
              data-test="no-match"
            >
              {{ t('viewers.realtime.noMatch', { noun, count }) }}
            </p>
          </div>
          <div
            class="relative min-h-[60vh] min-w-0 flex-1 md:block md:min-h-0"
            :class="state.mode === 'map' ? 'block' : 'hidden'"
          >
            <LiveMap
              :layers="mapLayers"
              :url="url"
              :feature-style="vehicleStyle"
            />
          </div>
        </div>

        <div v-else class="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <TableContent
            :rows="entity === 'trips' ? tripRecords : alertRecords"
            :cols="entity === 'trips' ? tripCols : alertCols"
            :show-detail="true"
            :record-location="recordLocation"
            compact-links
          />
          <p
            v-if="
              (entity === 'trips' ? tripRecords : alertRecords).length === 0
            "
            class="px-4 py-6 text-sm text-gray-700"
            data-test="no-match"
          >
            {{ t('viewers.realtime.noMatch', { noun, count }) }}
          </p>
        </div>

        <ToolBox>
          <ToolBoxSection
            :sectionKey="ToolBoxSectionKey.FILTERS"
            :title="t('viewers.realtime.filters.title')"
            :iconComponent="IconFilter"
          >
            <RealtimeFilters
              :entity="entity"
              :url="url"
              :terms="format.terms"
              :routes="rows.routes.value"
              :languages="rows.languages.value"
              :language="rows.language.value"
            />
          </ToolBoxSection>
        </ToolBox>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { MapLayerSpec } from '@odh/design-system/map';
import { storeToRefs } from 'pinia';
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import IconFilter from '@/components/svg/IconFilter.vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { computeCatalogRecordLocation } from '../../catalog/catalogLocation';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import ToolBox from '../../datasets/ui/toolBox/ToolBox.vue';
import ToolBoxSection from '../../datasets/ui/toolBox/ToolBoxSection.vue';
import { ToolBoxSectionKey } from '../../datasets/ui/toolBox/types';
import { provideLiveClock } from '../../live/liveClock';
import { liveFeatureStyle } from '../../live/liveStyle';
import { useStaleIds } from '../../live/useStale';
import FeedPanel from '../../live/ui/FeedPanel.vue';
import FilterChips from '../../live/ui/FilterChips.vue';
import ListMapSwitch from '../../live/ui/ListMapSwitch.vue';
import LiveBar from '../../live/ui/LiveBar.vue';
import LiveMap from '../../live/ui/LiveMap.vue';
import LiveState from '../../live/ui/LiveState.vue';
import { provideBodyHeader } from '../shell/bodyHeader';
import { alertColumns, tripColumns, vehicleColumns } from './columns';
import type { FormatOf } from './format';
import { useFeedFacts } from './useFeedFacts';
import RealtimeFilters from './RealtimeFilters.vue';
import { useRealtimeFeed } from './useRealtimeFeed';
import { useRealtimeRows, useRealtimeText } from './useRealtimeRows';
import { useRealtimeUrl } from './urlState';

const props = defineProps<{ formatOf: FormatOf }>();

const clock = provideLiveClock();

const { t } = useI18n();
const text = useRealtimeText();
const route = useRoute();
const url = useRealtimeUrl();
const state = computed(() => url.state.value);

const { entity, format, accessUrl, live, feed, count, ready } = useRealtimeFeed(
  props.formatOf,
  url
);

const formatName = computed(() =>
  t(`viewers.realtime.formats.${format.value.id}`)
);

const rows = useRealtimeRows(feed, entity, url, live.updatedAt);

provideBodyHeader({ activeFilters: rows.activeFilters });

const noun = computed(() => t(`viewers.realtime.nouns.${entity.value}`));

const tabs = computed(() => {
  const to = (tab: 'view' | 'feed') => ({
    query: Object.fromEntries(
      url.schema.write({ tab }, route.fullPath.split('?')[1] ?? '')
    ),
  });
  return [
    {
      id: 'view',
      label: t(`viewers.realtime.tabs.${entity.value}`),
      to: to('view'),
    },
    { id: 'feed', label: t('viewers.realtime.tabs.feed'), to: to('feed') },
  ];
});

const summary = computed(() =>
  feed.value == null
    ? undefined
    : t(`viewers.realtime.counts.${entity.value}`, count.value)
);

const facts = useFeedFacts(feed, live.size, format, live.policy);

const vehicleCols = computed(() =>
  vehicleColumns(
    t,
    format.value.terms,
    (feed.value?.vehicles ?? []).some((v) => v.delay != null)
  )
);
const tripCols = computed(() => tripColumns(t, format.value.terms));
const alertCols = computed(() => alertColumns(t, format.value.terms));

const vehicleRecords = computed(() =>
  computeRecordRows(vehicleCols.value, rows.vehicles.value, (v) => v.id)
);
const tripRecords = computed(() =>
  computeRecordRows(tripCols.value, rows.trips.value, (trip) => trip.id)
);
const alertRecords = computed(() =>
  computeRecordRows(alertCols.value, rows.alerts.value, (alert) => alert.id)
);

const selectedVehicle = computed(() =>
  state.value.sel?.layer === 'vehicles' ? state.value.sel.id : undefined
);

const selectVehicle = (id: string) =>
  url.set({
    sel: id === selectedVehicle.value ? undefined : { layer: 'vehicles', id },
  });

const vehicleList = useTemplateRef<HTMLElement>('vehicleList');

// A pin chosen on the map brings its row into view
watch(selectedVehicle, async (id) => {
  const index = vehicleRecords.value.findIndex((row) => row.recordId === id);
  if (index < 0) return;
  await nextTick();
  vehicleList.value
    ?.querySelectorAll('tbody tr')
    [index]?.scrollIntoView({ block: 'nearest' });
});

const shownIds = computed(() => new Set(rows.vehicles.value.map((v) => v.id)));

const mapLayers = computed<MapLayerSpec[]>(() => [
  {
    id: 'vehicles',
    title: t('viewers.realtime.tabs.vehicles'),
    color: 'map-kind-2',
    source: {
      type: 'live',
      marker: 'callout',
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

const { distributionId } = storeToRefs(useCatalogContextStore());
const recordLocation = computed(() => {
  const id = distributionId.value;
  return id == null
    ? undefined
    : (key: string) => computeCatalogRecordLocation(id, key);
});

// The record page leads back to the list as it was
const { setRouteQuery } = useTableViewRouteQueryStore();
watch(() => route.query, setRouteQuery, { immediate: true });
</script>
