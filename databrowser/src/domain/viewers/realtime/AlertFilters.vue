<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of the alerts: line, active now, the language of
their texts and order -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="realtime-filters"
    @submit.prevent
  >
    <RealtimeLineField :url="url" :term="routeTerm" :routes="routes" />
    <label class="flex items-center gap-2">
      <input
        type="checkbox"
        class="rounded-sm"
        :checked="url.state.value.active"
        data-test="filter-active"
        @change="
          url.set({ active: ($event.target as HTMLInputElement).checked })
        "
      />
      <span class="font-semibold">{{
        t('viewers.realtime.filters.active')
      }}</span>
    </label>
    <label v-if="languages.length > 0" class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.realtime.filters.language')
      }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="language"
        aria-describedby="realtime-filter-language-hint"
        data-test="filter-lang"
        @change="url.set({ lang: ($event.target as HTMLSelectElement).value })"
      >
        <option v-for="option in languages" :key="option" :value="option">
          {{ option || t('viewers.realtime.filters.noLanguage') }}
        </option>
      </select>
      <span id="realtime-filter-language-hint" class="text-xs text-gray-700">
        {{ t('viewers.realtime.filters.languageHint') }}
      </span>
    </label>
    <RealtimeSortField
      :url="url"
      :sorts="['feed', 'route']"
      :route-term="routeTerm"
    />
  </form>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import RealtimeLineField from './RealtimeLineField.vue';
import RealtimeSortField from './RealtimeSortField.vue';
import type { RealtimeUrl } from './urlState';

defineProps<{
  url: RealtimeUrl;
  routeTerm: string;
  routes: string[];
  // The languages of the feed's texts and the one shown
  languages: string[];
  language: string;
}>();

const { t } = useI18n();
</script>
