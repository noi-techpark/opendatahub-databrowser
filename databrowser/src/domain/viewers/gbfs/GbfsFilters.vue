<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of a GBFS system: plain fields, each written to the
address as it changes -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="gbfs-filters"
    @submit.prevent
  >
    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{ t('viewers.gbfs.filters.region') }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="url.state.value.region"
        @change="
          url.set({ region: ($event.target as HTMLSelectElement).value })
        "
      >
        <option value="">{{ t('viewers.gbfs.filters.all') }}</option>
        <option v-for="region in regions" :key="region.id" :value="region.id">
          {{ region.name ?? region.id }}
        </option>
      </select>
    </label>
    <label class="flex items-center gap-2">
      <input
        type="checkbox"
        class="rounded-sm"
        :checked="url.state.value.renting"
        @change="
          url.set({ renting: ($event.target as HTMLInputElement).checked })
        "
      />
      <span class="font-semibold">{{ t('viewers.gbfs.filters.renting') }}</span>
    </label>
  </form>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { Gbfs } from './gbfs';
import type { GbfsUrl } from './urlState';

defineProps<{ url: GbfsUrl; regions: Gbfs['regions'] }>();

const { t } = useI18n();
</script>
