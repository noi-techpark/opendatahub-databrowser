<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The sub-bar of a record page, between two dividers its page draws: the
way back to the list, the record's views as tabs and, at the end, the
actions of the view shown -->
<template>
  <div class="bg-gray-50 text-sm">
    <div class="overflow-x-auto whitespace-nowrap">
      <ContentAlignmentX class="flex items-center">
        <RecordBackLink v-bind="back" />
        <slot name="tabs">
          <TabLink
            v-for="tab in tabs"
            :key="tab.id"
            :label="tab.label"
            :to="tab.to"
            :active="tab.active"
            :aria-current="tab.active ? 'page' : undefined"
            :data-test="`${tab.id}-view-link`"
          />
        </slot>
        <div v-if="$slots.actions" class="ml-auto flex items-center space-x-2">
          <slot name="actions" />
        </div>
      </ContentAlignmentX>
    </div>
  </div>
</template>

<script lang="ts">
import type { RouteLocationRaw } from 'vue-router';

export interface RecordTab {
  id: string;
  label: string;
  to?: RouteLocationRaw;
  active: boolean;
}
</script>

<script setup lang="ts">
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import TabLink from '@/components/tab/TabLink.vue';
import RecordBackLink from './RecordBackLink.vue';

withDefaults(
  defineProps<{
    back: { to?: RouteLocationRaw; label: string };
    // The record's views; a page whose tabs come and go puts them in the
    // `tabs` slot instead
    tabs?: RecordTab[];
  }>(),
  { tabs: () => [] }
);
</script>
