<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <SeriesPage
    v-if="seriesRef != null"
    :key="recordId"
    :series-ref="seriesRef"
  />
  <StationDetail v-else />
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, defineAsyncComponent } from 'vue';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { computeCatalogRecordLocation } from '../../../catalog/catalogLocation';
import { seriesOfRecord } from '../seriesRecord';
import SeriesPage from './SeriesPage.vue';
import { provideSeriesRecordLocation } from './seriesTableContext';

const StationDetail = defineAsyncComponent(
  () => import('../../../datasets/ui/detailView/DetailView.vue')
);

const { recordId, distributionId, distribution } = storeToRefs(
  useCatalogContextStore()
);

const seriesRef = computed(() =>
  recordId.value == null || distribution.value == null
    ? undefined
    : seriesOfRecord(recordId.value, distribution.value)
);

// The series of a station open here, in the same distribution
provideSeriesRecordLocation((key) =>
  computeCatalogRecordLocation(distributionId.value ?? '', key)
);
</script>
