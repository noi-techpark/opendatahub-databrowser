<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The sub-bar of a live page, wired to the page's live document and to the
keys every live page has in its address: the tab, the pause and the choice
for a large feed -->
<template>
  <LiveBar
    :tabs="tabs"
    :active="url.state.value.tab"
    :status="live.status.value"
    :reading="live.reading.value"
    :updated-at="live.updatedAt.value"
    :next-at="live.nextAt.value"
    :size="live.size.value"
    :choice="live.policy.value.large"
    :paused="url.state.value.pause"
    :summary="summary"
    @pause="url.set({ pause: $event })"
    @refresh="live.refresh"
    @choose="url.set({ refresh: $event })"
  >
    <template v-if="$slots.start" #start>
      <slot name="start" />
    </template>
    <template v-if="$slots.mode" #mode>
      <slot name="mode" />
    </template>
  </LiveBar>
</template>

<script lang="ts">
import type { Ref } from 'vue';
import type { LargeFeedChoice } from '../liveFeed';

/** The keys of a live page's address that its sub-bar reads and writes. */
export interface LivePageUrl {
  readonly state: Readonly<Ref<{ tab: string; pause: boolean }>>;
  set(patch: { pause?: boolean; refresh?: LargeFeedChoice }): void;
}
</script>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import type { LiveDocument } from '../useLiveDocument';
import LiveBar from './LiveBar.vue';

withDefaults(
  defineProps<{
    live: Omit<LiveDocument<unknown>, 'doc'>;
    url: LivePageUrl;
    tabs: { id: string; label: string; to: RouteLocationRaw }[];
    // What the last read held, such as "70 vehicles"
    summary?: string;
  }>(),
  { summary: undefined }
);
</script>
