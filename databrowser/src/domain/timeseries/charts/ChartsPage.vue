<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <AppLayout fill>
    <div
      v-if="$slots.switch"
      class="flex border-b border-gray-300 px-3 py-2 md:px-4"
    >
      <slot name="switch" />
    </div>
    <!-- The page fills the window below the header: each column scrolls in
    itself, so the drawer and its tray stay in view -->
    <div
      class="flex min-h-0 flex-1 flex-col md:flex-row"
      data-test="charts-page"
    >
      <aside
        class="scroll-panel shrink-0 border-b border-gray-300 max-md:max-h-[33%] md:w-72 md:border-r md:border-b-0"
        :aria-label="t('timeseries.charts.rail')"
        data-test="charts-rail-panel"
      >
        <button
          type="button"
          class="flex w-full items-center justify-between px-4 py-3 font-semibold md:hidden"
          :aria-expanded="railOpen"
          data-test="charts-rail-toggle"
          data-tour="charts-rail-toggle"
          @click="railOpen = !railOpen"
        >
          {{ t('timeseries.charts.seriesCount', { count: cards.length }) }}
          <IconStrokedArrowDown
            class="size-5 stroke-current transition-transform"
            :class="{ 'rotate-180': railOpen }"
          />
        </button>
        <div
          class="flex-col gap-2 px-3 pb-3 md:flex md:py-3"
          :class="railOpen ? 'flex' : 'hidden'"
          data-test="charts-rail"
        >
          <ButtonCustom
            ref="addButton"
            class="flex w-full items-center justify-center gap-2"
            :size="Size.sm"
            data-test="charts-add-series"
            data-tour="charts-add-series"
            @click="openAddSeries"
          >
            <IconAdd class="size-4" />
            {{ t('timeseries.charts.addSeries') }}
          </ButtonCustom>
          <ul class="flex flex-col gap-2">
            <ChartsSeriesCard
              v-for="card in cards"
              :key="card.key"
              :card="card"
              :panel-count="panels.length"
              :move-targets="moveTargetsOf(card)"
              :inspect-location="inspectLocation(card)"
              @move="moveSeries(card.key, $event)"
              @remove="removeSeries(card.key)"
            />
          </ul>
        </div>
      </aside>

      <div
        class="scroll-panel flex min-h-0 min-w-0 flex-1 flex-col bg-gray-50"
        data-test="charts-main"
        data-tour="charts-main"
      >
        <div
          class="flex flex-wrap items-start gap-3 border-b border-gray-300 bg-white px-3 py-2 md:px-4"
        >
          <RangePicker
            class="min-w-0 flex-1"
            :selection="selection"
            :presets="presets"
            :range="range"
            @update:selection="setRange"
          />
          <label
            class="hidden items-center gap-2 self-center text-sm md:flex"
            data-test="charts-value-row"
          >
            <ToggleCustom
              :model-value="valueRow"
              inactive-border-class="border-gray-400"
              inactive-bg-class="bg-gray-400"
              @update:model-value="setValueRow"
            />
            {{ t('timeseries.charts.valueRow') }}
          </label>
          <ButtonCustom
            :variant="Variant.ghost"
            :size="Size.xs"
            class="px-4 py-2"
            data-test="charts-add-chart"
            data-tour="charts-add-chart"
            @click="addPanel"
          >
            {{ t('timeseries.charts.addChart') }}
          </ButtonCustom>
        </div>

        <p
          v-if="clamped"
          role="status"
          class="mx-3 mt-3 bg-hint-warning-secondary px-3 py-2 text-sm md:mx-4"
          data-test="charts-clamped"
        >
          {{ t('timeseries.range.clamped') }}
        </p>

        <Alert
          v-if="overflow"
          tone="warning"
          class="mx-3 mt-3 md:mx-4"
          data-test="charts-url-overflow"
        >
          {{ t('timeseries.charts.urlOverflow') }}
        </Alert>

        <div
          v-if="panels.length === 0"
          class="m-3 rounded-sm border border-dashed border-gray-400 bg-white p-6 text-center md:m-4"
          data-test="charts-empty"
        >
          <p class="font-semibold">{{ t('timeseries.charts.empty.title') }}</p>
          <p class="mt-1 text-sm text-gray-700">
            {{ t('timeseries.charts.empty.hint') }}
          </p>
        </div>

        <div class="flex flex-col gap-3 p-3 md:gap-4 md:p-4">
          <ChartsPanel
            v-for="(panel, i) in panels"
            :key="panel.id"
            :panel="panel"
            :selection="selection"
            :range="range"
            :now="hasForecast(panel) ? now : undefined"
            :first="i === 0"
            :last="i === panels.length - 1"
            :value-row="valueRow"
            @shift="shiftPanel(panel.id, $event)"
            @remove="removePanel(panel.id)"
            @hide="hideSeries(panel.id, $event)"
            @show-gaps="showGaps(panel.id, $event)"
          />
        </div>
      </div>

      <AddSeriesPanel
        v-if="addSeriesState != null"
        :state="addSeriesState"
        :panels="state.panels"
        :shown="keys"
        :unit-of="unitOf"
        :session="addSeriesSession"
        :opener="addButton?.$el"
        @update="setAddSeries"
        @add="addSeries"
        @close="setAddSeries(null)"
      />
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { Alert } from 'opendatahub-vue-design';
import { ref, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import IconAdd from '@/components/svg/IconAdd.vue';
import ToggleCustom from '@/components/toggle/ToggleCustom.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';
import AppLayout from '@/layouts/AppLayout.vue';
import { computeCatalogRecordLocation } from '../../catalog/catalogLocation';
import RangePicker from '../ui/RangePicker.vue';
import ChartsPanel from './ChartsPanel.vue';
import ChartsSeriesCard from './ChartsSeriesCard.vue';
import AddSeriesPanel from './addSeries/AddSeriesPanel.vue';
import { useAddSeriesSession } from './addSeries/addSeriesSession';
import { emptyAddSeries } from './addSeries/addSeriesUrlState';
import type { PanelView, RailCard } from './chartsPanels';
import { useChartsPage } from './useChartsPage';

const { t } = useI18n();

const {
  state,
  addSeriesState,
  unitOf,
  range,
  selection,
  clamped,
  valueRow,
  overflow,
  setValueRow,
  presets,
  now,
  panels,
  cards,
  keys,
  setRange,
  addSeries,
  removeSeries,
  moveSeries,
  addPanel,
  removePanel,
  shiftPanel,
  hideSeries,
  showGaps,
  setAddSeries,
} = useChartsPage();

const railOpen = ref(false);

const addSeriesSession = useAddSeriesSession();
const addButton = useTemplateRef<ComponentPublicInstance>('addButton');

const openAddSeries = () =>
  setAddSeries(addSeriesState.value ?? emptyAddSeries());

const moveTargetsOf = (card: RailCard) =>
  state.value.panels
    .map((panel, index) => ({ id: panel.id, index, size: panel.keys.length }))
    .filter((p) => p.id !== card.panelId);

// The series' record in the dataset that holds it
const inspectLocation = (card: RailCard) =>
  card.catalogDataset == null
    ? undefined
    : computeCatalogRecordLocation(card.catalogDataset, card.info.key);

const hasForecast = (panel: PanelView) =>
  panel.series.some((series) => series.forecast);
</script>
