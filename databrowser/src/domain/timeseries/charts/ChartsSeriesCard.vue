<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <li
    class="flex items-start gap-2 rounded-sm border border-gray-300 bg-white py-2 pr-1 pl-2"
    data-test="charts-series-card"
  >
    <ChartSwatch :entry="swatch" class="mt-1" />
    <div class="min-w-0 flex-1 text-sm leading-snug">
      <p class="truncate font-semibold" :title="stationName">
        {{ stationName }}
      </p>
      <p class="truncate" :title="card.info.label">{{ card.info.label }}</p>
      <p class="text-xs text-gray-700">
        {{
          t('timeseries.charts.every', {
            period: periodText(card.info.ref.mperiod),
          })
        }}
        <span v-if="panelCount > 1" class="ml-2">{{
          t('timeseries.charts.chartN', { n: card.panelIndex + 1 })
        }}</span>
      </p>
      <p
        v-if="card.info.kind === 'json'"
        class="mt-1 text-xs text-gray-700"
        data-test="charts-series-json"
      >
        {{ t('timeseries.charts.jsonNotDrawn') }}
      </p>
    </div>

    <Menu as="div" class="relative">
      <MenuButton
        class="rounded-sm p-1 text-gray-900 hover:bg-gray-100 focus-visible:outline-1 focus-visible:outline-green-500"
        :aria-label="
          t('timeseries.charts.seriesMenu', { label: card.info.label })
        "
        data-test="charts-series-menu"
      >
        <IconThreeDots class="size-5 fill-current" />
      </MenuButton>
      <MenuItems
        class="absolute right-0 z-30 mt-1 w-56 rounded-sm border border-gray-300 bg-white py-1 text-sm shadow-lg focus:outline-none"
      >
        <MenuItem
          v-for="target in moveTargets"
          :key="target.id"
          v-slot="{ active }"
        >
          <button
            type="button"
            class="block w-full px-4 py-2 text-left"
            :class="{ 'bg-gray-100': active }"
            data-test="charts-series-move"
            @click="emit('move', target.id)"
          >
            {{ t('timeseries.charts.moveTo', { n: target.index + 1 }) }}
          </button>
        </MenuItem>
        <MenuItem v-slot="{ active }">
          <button
            type="button"
            class="block w-full px-4 py-2 text-left"
            :class="{ 'bg-gray-100': active }"
            data-test="charts-series-move-new"
            @click="emit('move', 'new')"
          >
            {{ t('timeseries.charts.moveToNew') }}
          </button>
        </MenuItem>
        <MenuItem v-if="inspectLocation != null" v-slot="{ active }">
          <RouterLink
            :to="inspectLocation"
            class="block w-full px-4 py-2 text-left"
            :class="{ 'bg-gray-100': active }"
            data-test="charts-series-inspect"
          >
            {{ t('timeseries.charts.inspect') }}
          </RouterLink>
        </MenuItem>
        <MenuItem v-slot="{ active }">
          <button
            type="button"
            class="block w-full px-4 py-2 text-left text-hint-error"
            :class="{ 'bg-gray-100': active }"
            data-test="charts-series-remove"
            @click="emit('remove')"
          >
            {{ t('timeseries.charts.remove') }}
          </button>
        </MenuItem>
      </MenuItems>
    </Menu>
  </li>
</template>

<script setup lang="ts">
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePeriodText } from '../ui/usePeriodText';
import { RouteLocationRaw } from 'vue-router';
import ChartSwatch from '@/components/chart/ChartSwatch.vue';
import type { LegendEntry } from '@/components/chart/entries';
import { seriesStyle } from '@/components/chart/seriesStyle';
import IconThreeDots from '@/components/svg/IconThreeDots.vue';
import { RailCard } from './useChartsPage';

const props = defineProps<{
  card: RailCard;
  panelCount: number;
  // Charts with room for one more series, the card's own excluded
  moveTargets: { id: string; index: number }[];
  inspectLocation?: RouteLocationRaw;
}>();

const emit = defineEmits<{ move: [to: string]; remove: [] }>();

const { t } = useI18n();
const periodText = usePeriodText();

const stationName = computed(
  () => props.card.info.stationName ?? props.card.info.ref.scode
);

const swatch = computed<LegendEntry>(() => ({
  key: props.card.info.key,
  kind: props.card.info.kind === 'string' ? 'string' : 'number',
  style: seriesStyle(props.card.styleIndex),
  text: {
    label: props.card.info.label,
    name: props.card.info.label,
    title: props.card.info.label,
  },
}));
</script>
