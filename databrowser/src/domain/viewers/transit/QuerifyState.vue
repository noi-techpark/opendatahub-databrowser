<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Every state of the graph of a dataset but a loaded one: loading,
no graph yet, the service unavailable, a failed answer -->
<template>
  <ContentAlignmentX class="py-6">
    <div
      v-if="loading"
      role="status"
      class="flex animate-pulse flex-col gap-3"
      data-test="transit-loading"
    >
      <span class="text-sm text-gray-700">{{
        t('viewers.transit.state.loading')
      }}</span>
      <div class="h-3 w-80 max-w-full rounded-sm bg-gray-100"></div>
      <div class="flex gap-4 overflow-hidden">
        <div
          v-for="n in 6"
          :key="n"
          class="h-6 w-20 shrink-0 rounded-sm bg-gray-100"
        ></div>
      </div>
      <div
        v-for="n in 8"
        :key="`row${n}`"
        class="h-9 w-full rounded-sm bg-gray-50"
      ></div>
    </div>

    <section
      v-else-if="failure === 'not-found'"
      class="flex max-w-2xl flex-col gap-2 rounded-sm border border-gray-300 bg-gray-50 p-4"
      data-test="transit-no-graph"
      data-tour="transit-no-graph"
    >
      <h2 class="font-semibold">{{ t('viewers.transit.state.noGraph') }}</h2>
      <p class="text-sm text-gray-700">
        {{ t('viewers.transit.state.noGraphHint') }}
      </p>
      <a
        class="self-start text-sm text-green-500 underline"
        :href="catalogDatasetUrl(catalogDataset)"
        >{{ t('viewers.transit.state.openInCatalog') }}</a
      >
    </section>

    <TransitFailure
      v-else
      :failure="failure"
      :message="error?.message"
      @retry="emit('retry')"
    />
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import { catalogDatasetUrl } from '../../catalog/catalogApi';
import { failureOfError } from './api/querifyApi';
import TransitFailure from './TransitFailure.vue';
import { useCatalogDatasetId } from './useTransitContext';

const props = defineProps<{ loading: boolean; error: Error | null }>();

const emit = defineEmits<{ retry: [] }>();

const { t } = useI18n();

const catalogDataset = useCatalogDatasetId();

const failure = computed(() => failureOfError(props.error));
</script>
