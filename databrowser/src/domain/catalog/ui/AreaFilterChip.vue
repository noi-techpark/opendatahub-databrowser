<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div v-if="bbox != null" class="flex items-center gap-2 px-4 py-2">
    <span
      class="inline-flex items-center gap-2 rounded-sm bg-hint-calm-secondary px-3 py-1 text-sm text-hint-calm"
      :title="t('catalog.area.hint')"
      data-test="area-filter-chip"
    >
      <span>{{ t('catalog.area.label') }}: {{ formatBbox(bbox) }}</span>
      <button
        type="button"
        class="font-bold"
        :aria-label="t('catalog.area.remove')"
        data-test="area-filter-remove"
        @click="remove"
      >
        ×
      </button>
    </span>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { formatBbox } from '../adapters';
import { useCatalogContextStore } from '../catalogContextStore';
import { bboxQueryKey } from '../routeKeys';

const { t } = useI18n();
const router = useRouter();

const { bbox } = storeToRefs(useCatalogContextStore());

// Another area shows other records, so the current page makes no sense
const pageParameters = ['pagenumber', 'offset'];

const remove = () => {
  const query = { ...router.currentRoute.value.query };
  for (const key of [bboxQueryKey, ...pageParameters]) {
    delete query[key];
  }
  router.push({ query });
};
</script>
