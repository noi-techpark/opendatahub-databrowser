<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <label class="flex flex-col gap-1">
    <span class="font-semibold">{{ term }}</span>
    <select
      class="rounded-sm border-gray-400 text-sm"
      :value="url.state.value.line[0] ?? ''"
      data-test="filter-line"
      @change="setLine(($event.target as HTMLSelectElement).value)"
    >
      <option value="">
        {{ t('viewers.realtime.filters.all', { count: routes.length }) }}
      </option>
      <option v-for="route in routes" :key="route" :value="route">
        {{ route }}
      </option>
    </select>
  </label>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { RealtimeUrl } from './urlState';

const props = defineProps<{
  url: RealtimeUrl;
  term: string;
  routes: string[];
}>();

const { t } = useI18n();

const setLine = (value: string) =>
  props.url.set({ line: value === '' ? [] : [value] });
</script>
