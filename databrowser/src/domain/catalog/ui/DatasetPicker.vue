<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex min-h-0 flex-col gap-3" data-test="dataset-picker">
    <p v-if="isLoading" class="text-dialog">
      {{ t('catalog.picker.loading') }}
    </p>
    <p v-else-if="error != null" class="text-hint-error">
      {{ t('catalog.picker.error') }}
    </p>

    <template v-else-if="selectedDataset == null">
      <label class="flex flex-col gap-1">
        <span class="text-sm font-semibold text-black">{{
          t('catalog.picker.search')
        }}</span>
        <input
          v-model="searchTerm"
          type="search"
          class="h-11 rounded-sm border border-lightgray px-3"
          data-test="dataset-picker-search"
        />
      </label>

      <ul
        class="flex max-h-96 flex-col overflow-y-auto"
        :aria-label="t('catalog.picker.datasets')"
      >
        <li v-for="dataset in visibleDatasets" :key="dataset.id">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-gray-50"
            :class="{ 'font-bold': dataset.id === currentDatasetId }"
            :data-test="`dataset-option-${dataset.id}`"
            @click="pickDataset(dataset)"
          >
            <span>{{ dataset.title }}</span>
          </button>
        </li>
        <li v-if="visibleDatasets.length === 0" class="px-3 py-2 text-dialog">
          {{ t('catalog.picker.noResults') }}
        </li>
      </ul>
    </template>

    <template v-else>
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="text-sm underline"
          data-test="dataset-picker-back"
          @click="selectedDatasetId = undefined"
        >
          {{ t('catalog.picker.back') }}
        </button>
        <h2 class="font-bold text-black">
          {{
            t('catalog.picker.distributionsOf', {
              dataset: selectedDataset.title,
            })
          }}
        </h2>
      </div>

      <ul class="flex max-h-96 flex-col overflow-y-auto">
        <li
          v-for="distribution in selectedDataset.distributions"
          :key="distribution.id"
          class="border-b border-lightgray px-3 py-2 last:border-b-0"
        >
          <button
            v-if="distribution.unavailable == null"
            type="button"
            class="flex w-full flex-col gap-0.5 text-left hover:bg-gray-50"
            :class="{
              'font-bold': distribution.id === currentDistributionId,
            }"
            :data-test="`distribution-option-${distribution.id}`"
            @click="open(distribution.id)"
          >
            <span>{{ distribution.title }}</span>
            <span class="text-sm font-normal text-dialog">
              {{ distribution.entity }} · {{ distribution.nature }}
              <span v-if="distribution.deprecated"
                >· {{ t('catalog.picker.deprecated') }}</span
              >
            </span>
          </button>

          <div
            v-else
            class="flex flex-col gap-0.5 text-dialog"
            :data-test="`distribution-disabled-${distribution.id}`"
          >
            <span>{{ distribution.title }}</span>
            <span class="text-sm">
              {{ distribution.entity }} · {{ distribution.nature }} ·
              {{
                distribution.unavailable === 'unsupported-nature' ||
                distribution.unavailable === 'unsupported-format'
                  ? t('catalog.picker.notSupportedYet')
                  : t('catalog.picker.noView')
              }}
            </span>
            <span class="flex flex-wrap gap-x-3 text-sm">
              <a
                v-for="tool in distribution.tools"
                :key="tool.id"
                class="underline"
                :href="fillToolUrl(tool.urlTemplate, distribution.summary)"
              >
                {{
                  t('catalog.picker.openIn', {
                    tool:
                      pickLocalized(tool.detail, language)?.title ?? tool.id,
                  })
                }}
              </a>
              <a
                class="underline"
                :href="catalogDistributionUrl(distribution.id)"
              >
                {{ t('catalog.picker.openInCatalog') }}
              </a>
            </span>
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useUserSettings } from '../../user/userSettings';
import { catalogDistributionUrl } from '../catalogApi';
import { DatasetOption } from '../datasetOptions';
import { openDistribution } from '../openDistribution';
import { pickLocalized } from '../localized';
import { fillToolUrl } from '../toolLinks';
import { useDatasetOptions } from '../useDatasetOptions';

defineProps<{
  currentDatasetId?: string;
  currentDistributionId?: string;
}>();

const emit = defineEmits<{ (event: 'opened', distributionId: string): void }>();

const { t } = useI18n();
const router = useRouter();
const queryClient = useQueryClient();

const { options, isLoading, error } = useDatasetOptions();

const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

const searchTerm = ref('');
const selectedDatasetId = ref<string>();

const visibleDatasets = computed(() => {
  const term = searchTerm.value.trim().toLowerCase();
  return options.value.filter(({ title }) =>
    title.toLowerCase().includes(term)
  );
});

const selectedDataset = computed(() =>
  options.value.find(({ id }) => id === selectedDatasetId.value)
);

const open = (distributionId: string) => {
  openDistribution(queryClient, router, distributionId);
  emit('opened', distributionId);
};

// With exactly one openable distribution the second level adds nothing
const pickDataset = (dataset: DatasetOption) => {
  if (dataset.openable.length === 1) {
    open(dataset.openable[0].id);
    return;
  }
  selectedDatasetId.value = dataset.id;
};
</script>
