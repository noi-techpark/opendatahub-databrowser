<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The raw view of an entity: the request and the service's answer as it
came -->
<template>
  <ContentAlignmentX class="flex flex-col gap-3 py-4" data-test="transit-raw">
    <code class="block rounded-sm bg-gray-50 p-3 font-mono text-sm break-all"
      >GET {{ request }}</code
    >
    <pre
      class="max-h-[60vh] overflow-auto rounded-sm border border-gray-300 bg-white p-3 font-mono text-xs"
      >{{ answer }}</pre>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';

const props = defineProps<{ request: string; entity: unknown }>();

const answer = computed(() => JSON.stringify(props.entity, null, 2));
</script>
