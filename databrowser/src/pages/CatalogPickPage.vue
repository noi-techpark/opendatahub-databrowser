<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The table before a dataset is chosen: the selector of the table
header, open on the page, next to discovery's rail of facets. The facets
narrow the collections it lists, its search finds in them as in the header, and
choosing a dataset opens its table. What is searched and chosen lives in
the address -->
<template>
  <AppLayout fill>
    <div class="flex border-b border-gray-300 px-3 py-2 md:px-4">
      <ViewSwitch current="table" />
    </div>
    <FilterLayout
      fill
      class="bg-surface"
      :filter-count="activeCount"
      :filters-label="t('catalog.choose.filters')"
      :apply-label="t('catalog.choose.showResults')"
      :close-label="t('catalog.choose.close')"
      data-test="choose-data"
    >
      <template #filters>
        <ChooseDataFilters :options="options" :state="state" @toggle="toggle" />
      </template>

      <div
        :class="[
          containerPadding,
          'flex min-h-0 w-full flex-1 flex-col gap-3 pt-4 sm:pt-6',
        ]"
      >
        <div>
          <h1 class="text-title">{{ t('catalog.choose.title') }}</h1>
          <p class="text-ui text-ink-muted" data-test="table-empty">
            {{ t('catalog.choose.hint') }}
          </p>
        </div>
        <ActiveFilters
          :filters="chips"
          :heading="t('catalog.choose.activeFilters')"
          :clear-label="t('catalog.choose.clearAll')"
          :remove-label="t('catalog.choose.removeFilter')"
          @remove="removeChip"
          @clear="clearAll"
        />
        <CollectionPicker
          v-model:search="search"
          class="flex-1 pb-3"
          :collections="collections"
        />
      </div>
    </FilterLayout>
  </AppLayout>
</template>

<script setup lang="ts">
import {
  ActiveFilters,
  containerPadding,
  FilterLayout,
} from 'opendatahub-vue-design';
import { useI18n } from 'vue-i18n';
import ChooseDataFilters from '@/domain/catalog/ui/ChooseDataFilters.vue';
import CollectionPicker from '@/domain/catalog/ui/CollectionPicker.vue';
import { useChooseData } from '@/domain/catalog/useChooseData';
import ViewSwitch from '@/domain/home/ui/ViewSwitch.vue';
import AppLayout from '@/layouts/AppLayout.vue';

const { t } = useI18n();

const {
  options,
  state,
  collections,
  search,
  toggle,
  chips,
  activeCount,
  removeChip,
  clearAll,
} = useChooseData();
</script>
