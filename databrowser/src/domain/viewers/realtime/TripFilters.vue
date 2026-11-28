<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of the trips: line, least delay and order -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="realtime-filters"
    @submit.prevent
  >
    <RealtimeLineField :url="url" :term="routeTerm" :routes="routes" />
    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.realtime.filters.delay')
      }}</span>
      <input
        type="number"
        min="1"
        inputmode="numeric"
        class="rounded-sm border-gray-400 text-sm"
        :value="url.state.value.delay ?? ''"
        :placeholder="t('viewers.realtime.filters.anyDelay')"
        aria-describedby="realtime-filter-delay-hint"
        data-test="filter-delay"
        @change="setDelay(($event.target as HTMLInputElement).value)"
      />
      <span id="realtime-filter-delay-hint" class="text-xs text-gray-700">
        {{ t('viewers.realtime.filters.delayHint') }}
      </span>
    </label>
    <RealtimeSortField
      :url="url"
      :sorts="['feed', 'delay', 'route']"
      :route-term="routeTerm"
    />
  </form>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import RealtimeLineField from './RealtimeLineField.vue';
import RealtimeSortField from './RealtimeSortField.vue';
import type { RealtimeUrl } from './urlState';

const props = defineProps<{
  url: RealtimeUrl;
  routeTerm: string;
  routes: string[];
}>();

const { t } = useI18n();

const setDelay = (value: string) => {
  const minutes = Number(value);
  props.url.set({
    delay: Number.isInteger(minutes) && minutes > 0 ? minutes : undefined,
  });
};
</script>
