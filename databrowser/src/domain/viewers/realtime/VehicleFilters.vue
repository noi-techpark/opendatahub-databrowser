<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of the vehicles: plain fields, each written to the
address as it changes -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="realtime-filters"
    @submit.prevent
  >
    <RealtimeLineField :url="url" :term="routeTerm" :routes="routes" />
    <RealtimeSortField
      :url="url"
      :sorts="['feed', 'age', 'route']"
      :route-term="routeTerm"
    />
  </form>
</template>

<script setup lang="ts">
import RealtimeLineField from './RealtimeLineField.vue';
import RealtimeSortField from './RealtimeSortField.vue';
import type { RealtimeUrl } from './urlState';

defineProps<{ url: RealtimeUrl; routeTerm: string; routes: string[] }>();
</script>
