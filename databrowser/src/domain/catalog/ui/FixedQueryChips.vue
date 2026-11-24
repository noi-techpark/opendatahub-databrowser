<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    v-if="chips.length > 0 || conflicts.length > 0"
    class="flex flex-col gap-2 px-4 py-2"
  >
    <ul
      v-if="chips.length > 0"
      class="flex flex-wrap items-center gap-2"
      :aria-label="t('catalog.fixedQuery.label')"
    >
      <li
        v-for="chip in chips"
        :key="chip.key"
        class="inline-flex items-center gap-2 rounded-sm bg-gray-100 px-3 py-1 text-sm text-black"
        :title="t('catalog.fixedQuery.hint')"
        data-test="fixed-query-chip"
      >
        <span class="text-dialog">{{ t('catalog.fixedQuery.label') }}</span>
        <code>{{ chip.key }}={{ chip.value }}</code>
      </li>
    </ul>

    <p
      v-for="conflict in conflicts"
      :key="conflict.key"
      class="rounded-sm border-l-4 border-[#ffc107] bg-[#fff3cd] px-3 py-2 text-sm text-[#664d03]"
      data-test="fixed-query-conflict"
    >
      {{
        t('catalog.fixedQuery.conflict', {
          key: conflict.key,
          user: conflict.user,
          fixed: conflict.fixed,
        })
      }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDatasetBaseInfoStore } from '@/domain/datasets/config/store/datasetBaseInfoStore';
import { computeFixedQueryConflicts } from '@/domain/datasets/location/apiLocation';
import { useCatalogContextStore } from '../catalogContextStore';

const { t } = useI18n();

const { isCatalogRoute, target } = storeToRefs(useCatalogContextStore());
const { datasetDomain, datasetQuery } = storeToRefs(useDatasetBaseInfoStore());

// A path route holds the fixed query in its URL as ordinary parameters
const chips = computed(() =>
  isCatalogRoute.value
    ? Object.entries(target.value?.query ?? {}).map(([key, value]) => ({
        key,
        value: Array.isArray(value) ? value.join(',') : value,
      }))
    : []
);

const conflicts = computed(() =>
  isCatalogRoute.value
    ? computeFixedQueryConflicts(
        datasetDomain.value ?? 'unknown',
        datasetQuery.value
      )
    : []
);
</script>
