<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The body of a GBFS distribution: its access URL is the discovery file,
and the feeds it lists are parts of one system, switched in the sub-bar of
the one page, never pages of their own -->
<template>
  <section
    class="flex min-h-0 flex-1 flex-col overflow-y-auto"
    data-test="gbfs-body"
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
      <template v-if="mapped && gbfs != null" #mode>
        <ListMapSwitch
          :mode="state.mode"
          @update:mode="url.set({ mode: $event })"
        />
      </template>
    </LiveBar>

    <LiveState
      v-if="gbfs == null"
      :status="live.status.value"
      :url="accessUrl"
      :noun="t('viewers.gbfs.nouns.stations')"
      format="GBFS JSON"
      :interval="live.policy.value.interval"
    />

    <template v-else-if="mapped">
      <p
        v-if="live.status.value.state === 'error'"
        role="alert"
        class="bg-hint-error-secondary px-4 py-2 text-sm"
        data-test="live-stale"
      >
        {{
          t('live.state.stale', {
            at:
              live.updatedAt.value == null
                ? '–'
                : dateTime(live.updatedAt.value),
          })
        }}
      </p>
      <GbfsMap :gbfs="gbfs" :url="url" :read-at="live.updatedAt.value" />
    </template>

    <GbfsSystem v-else-if="state.tab === 'system'" :gbfs="gbfs" />

    <GbfsFeeds
      v-else
      :gbfs="gbfs"
      :feed="state.feed"
      :size="live.size.value"
      :threshold="live.policy.value.threshold"
      @update:feed="url.set({ feed: $event })"
    />
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { useNarrowScreen } from '../../home/useNarrowScreen';
import { provideLiveClock } from '../../live/liveClock';
import { dateTime } from '../../live/liveTime';
import { useLiveDocument } from '../../live/useLiveDocument';
import ListMapSwitch from '../../live/ui/ListMapSwitch.vue';
import LiveBar from '../../live/ui/LiveBar.vue';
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
const route = useRoute();
const url = useGbfsUrl();
const state = computed(() => url.state.value);

const { distribution } = storeToRefs(useCatalogContextStore());
const accessUrl = computed(() => distribution.value?.accessURL ?? '');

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
  const to = (tab: typeof state.value.tab) => ({
    query: Object.fromEntries(
      url.schema.write({ tab }, route.fullPath.split('?')[1] ?? '')
    ),
  });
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
