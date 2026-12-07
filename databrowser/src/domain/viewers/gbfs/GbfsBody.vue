<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The body of a GBFS dataset: its access URL is the discovery file,
and the feeds it lists are parts of one system, switched in the sub-bar of
the one page, never pages of their own -->
<template>
  <section
    class="flex min-h-0 flex-1 flex-col overflow-y-auto"
    data-test="gbfs-body"
  >
    <LivePageBar :live="live" :url="url" :tabs="tabs" :summary="summary">
      <template v-if="mapped && gbfs != null" #mode>
        <ListMapSwitch
          :mode="state.mode"
          @update:mode="url.set({ mode: $event })"
        />
      </template>
    </LivePageBar>

    <LiveState
      v-if="gbfs == null"
      :status="live.status.value"
      :url="accessUrl"
      :noun="t('viewers.gbfs.nouns.stations')"
      :format="t('viewers.gbfs.format')"
      :interval="live.policy.value.interval"
    />

    <template v-else-if="mapped">
      <LiveStaleNotice :live="live" />
      <GbfsMap
        :gbfs="gbfs"
        :url="url"
        :read-at="live.updatedAt.value"
        :area="catalogDataset?.enhancement?.bbox"
      />
    </template>

    <GbfsSystem v-else-if="state.tab === 'system'" :gbfs="gbfs" />

    <GbfsFeeds
      v-else
      :gbfs="gbfs"
      :size="live.size.value"
      :threshold="live.policy.value.threshold"
    />
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { useNarrowScreen } from '@/components/utils/useNarrowScreen';
import { provideLiveClock } from '../../live/liveClock';
import { useLiveDocument } from '../../live/useLiveDocument';
import { useStateLocation } from '../../live/useStateLocation';
import ListMapSwitch from '../../live/ui/ListMapSwitch.vue';
import LivePageBar from '../../live/ui/LivePageBar.vue';
import LiveStaleNotice from '../../live/ui/LiveStaleNotice.vue';
import LiveState from '../../live/ui/LiveState.vue';
import { loadGbfs, type Gbfs } from './gbfs';
import GbfsFeeds from './GbfsFeeds.vue';
import GbfsMap from './GbfsMap.vue';
import GbfsSystem from './GbfsSystem.vue';
import { useGbfsUrl } from './urlState';

// GBFS status changes slowly and the feeds say so with their ttl
const gbfsInterval = 60_000;

provideLiveClock();

const { t } = useI18n();
const url = useGbfsUrl();
const state = computed(() => url.state.value);
const locationOf = useStateLocation(url.schema);

const { catalogDataset } = storeToRefs(useCatalogContextStore());
const accessUrl = computed(() => catalogDataset.value?.accessURL ?? '');

const live = useLiveDocument<Gbfs>({
  source: () =>
    accessUrl.value === ''
      ? undefined
      : {
          key: accessUrl.value,
          url: accessUrl.value,
          accept: 'application/json',
          decode: (body, open) => loadGbfs(accessUrl.value, body, open),
          count: (gbfs) => gbfs.stations.length + gbfs.vehicles.length,
        },
  interval: gbfsInterval,
  paused: () => state.value.pause,
  chosen: () => state.value.refresh,
  phone: useNarrowScreen(),
});

const gbfs = computed(() => live.doc.value);

const mapped = computed(
  () => state.value.tab === 'stations' || state.value.tab === 'vehicles'
);

const tabs = computed(() => {
  const to = (tab: typeof state.value.tab) => locationOf({ tab });
  const system = gbfs.value;
  const hasVehicles = system?.files.some((file) =>
    ['free_bike_status', 'vehicle_status'].includes(file.name)
  );
  return [
    {
      id: 'stations',
      label: t('viewers.gbfs.tabs.stations', {
        count: system?.stations.length ?? '',
      }),
      to: to('stations'),
    },
    ...(hasVehicles === false
      ? []
      : [
          {
            id: 'vehicles',
            label: t('viewers.gbfs.tabs.vehicles', {
              count: system?.vehicles.length ?? '',
            }),
            to: to('vehicles'),
          },
        ]),
    { id: 'system', label: t('viewers.gbfs.tabs.system'), to: to('system') },
    { id: 'feed', label: t('viewers.gbfs.tabs.feeds'), to: to('feed') },
  ];
});

const summary = computed(() =>
  gbfs.value == null
    ? undefined
    : t(
        'viewers.gbfs.feeds.count',
        gbfs.value.files.filter((file) => file.state === 'ok').length
      )
);
</script>
