<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Ids of lines, stops or trips, the first few and how many more: the feed
names them by id only -->
<template>
  <span v-if="items.length === 0" class="text-gray-600">–</span>
  <span v-else class="flex flex-wrap gap-1">
    <code
      v-for="item in items.slice(0, shown)"
      :key="item"
      class="rounded-sm bg-gray-50 px-1 font-mono text-xs"
      >{{ item }}</code
    >
    <span v-if="items.length > shown" class="text-xs text-gray-700">{{
      t('viewers.realtime.more', { count: items.length - shown })
    }}</span>
  </span>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

withDefaults(defineProps<{ items?: string[] }>(), { items: () => [] });

const { t } = useI18n();

const shown = 3;
</script>
