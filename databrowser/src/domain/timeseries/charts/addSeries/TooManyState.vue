<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A full first page: more stations match than one page holds, and the API
counts no total. Offers the station types of the loaded page, counted there,
the way over to timeseries, and the page itself -->
<template>
  <div class="flex flex-col gap-3 px-4 py-5" data-test="too-many">
    <h3 class="text-lg font-semibold">
      {{
        t('timeseries.charts.add.tooMany.title', {
          count: loaded.length,
          q: text,
        })
      }}
    </h3>
    <p class="text-sm text-gray-700">
      {{ t('timeseries.charts.add.tooMany.hint') }}
    </p>
    <h4 class="text-xs font-semibold tracking-wide text-gray-700 uppercase">
      {{ t('timeseries.charts.add.tooMany.byType', { count: loaded.length }) }}
    </h4>
    <ul class="flex flex-wrap gap-1.5">
      <li v-for="[stype, count] in typeCounts" :key="stype">
        <OptionButton data-test="too-many-stype" @click="emit('stype', stype)">
          {{ stype }} <span class="font-normal text-gray-700">{{ count }}</span>
        </OptionButton>
      </li>
    </ul>
    <TimeseriesHandoff :text="text" @go="emit('handoff')" />
    <button
      ref="listAnyway"
      type="button"
      class="self-start text-sm text-green-500 underline"
      data-test="too-many-list"
      @click="emit('list')"
    >
      {{
        t('timeseries.charts.add.tooMany.listAnyway', { count: loaded.length })
      }}
    </button>
  </div>
</template>

<script setup lang="ts">
import OptionButton from './OptionButton.vue';
import { computed, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import type { StationRow } from '../../timeseriesApi';
import { useFocusHandoff } from './panelFocus';
import TimeseriesHandoff from './TimeseriesHandoff.vue';

const props = defineProps<{ text: string; loaded: readonly StationRow[] }>();

const emit = defineEmits<{ stype: [string]; handoff: []; list: [] }>();

const { t } = useI18n();

// Listing replaces this state, and the button with it
useFocusHandoff(useTemplateRef<HTMLElement>('listAnyway'));

const typeCounts = computed(() => {
  const counts = new Map<string, number>();
  for (const { stype } of props.loaded)
    counts.set(stype, (counts.get(stype) ?? 0) + 1);
  return [...counts].sort(([, a], [, b]) => b - a);
});
</script>
