<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <AppLayout :show-app-footer="false">
    <div v-if="isError && noViewKey == null">
      <AlertError :title="'Error!'">{{ error?.message }}</AlertError>
    </div>

    <ContentDivider />

    <div class="relative flex h-full overflow-y-auto">
      <div class="flex flex-1 flex-col overflow-x-auto">
        <ContentAlignmentX>
          <DatasetHeader />
        </ContentAlignmentX>
        <NoViewConfigured v-if="noViewKey != null" :registry-key="noViewKey" />
        <template v-else-if="hasConfig || !isConfigured">
          <slot></slot>
        </template>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, onErrorCaptured, ref } from 'vue';
import { useCatalogContextStore } from '../../domain/catalog/catalogContextStore';
import { hostBodyHeader } from '../../domain/datasets/ui/header/bodyHeader';
import AlertError from '../../components/alert/AlertError.vue';
import ContentAlignmentX from '../../components/content/ContentAlignmentX.vue';
import ContentDivider from '../../components/content/ContentDivider.vue';
import { useDatasetBaseInfoStore } from '../../domain/datasets/config/store/datasetBaseInfoStore';
import { NoViewConfiguredError } from '../../domain/datasets/config/load/datasetConfigResolver';
import NoViewConfigured from '../../domain/datasets/ui/common/NoViewConfigured.vue';
import DatasetHeader from '../../domain/datasets/ui/header/DatasetHeader.vue';
import AppLayout from '../../layouts/AppLayout.vue';

const {
  hasConfig,
  isError,
  error: resolveError,
} = storeToRefs(useDatasetBaseInfoStore());

hostBodyHeader();

// A path route, and a viewer of an API family, render a DatasetConfig
const { viewer } = storeToRefs(useCatalogContextStore());
const isConfigured = computed(
  () => viewer.value == null || viewer.value.family != null
);

const capturedError = ref<Error>();
const error = computed(() => capturedError.value ?? resolveError.value);

// The registry has no view for the distribution, an explicit state
const noViewKey = computed(() =>
  resolveError.value instanceof NoViewConfiguredError
    ? resolveError.value.key
    : undefined
);

onErrorCaptured((hook) => {
  console.error('--------ERROR CAPTURED', hook);
  capturedError.value = hook;
});
</script>
