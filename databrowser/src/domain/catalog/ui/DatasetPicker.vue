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

    <template v-else>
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
        ref="list"
        class="relative flex max-h-96 flex-col overflow-y-auto"
        :aria-label="t('catalog.picker.datasets')"
        data-test="dataset-picker-list"
      >
        <li v-for="dataset in visibleDatasets" :key="dataset.id">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-gray-50"
            :class="{
              'font-bold': dataset.id === currentDatasetId,
              'bg-green-400/10': isCurrentOpenedDirectly(dataset),
            }"
            :aria-expanded="isGroup(dataset) ? isExpanded(dataset) : undefined"
            :aria-current="
              isCurrentOpenedDirectly(dataset) ? 'true' : undefined
            "
            :data-test="`dataset-option-${dataset.id}`"
            @click="pickDataset(dataset, $event)"
          >
            <span>{{ dataset.title }}</span>
            <IconArrowDown
              v-if="isGroup(dataset)"
              class="size-5 shrink-0 transition-transform"
              :class="{ 'rotate-180': isExpanded(dataset) }"
            />
          </button>

          <ul
            v-if="isExpanded(dataset)"
            class="mb-2 ml-3 flex flex-col border-l border-lightgray"
            :aria-label="
              t('catalog.picker.distributionsOf', { dataset: dataset.title })
            "
          >
            <li
              v-for="distribution in dataset.distributions"
              :key="distribution.id"
              class="border-b border-lightgray px-3 py-2 last:border-b-0"
            >
              <button
                v-if="distribution.unavailable == null"
                type="button"
                class="flex w-full flex-col gap-0.5 text-left hover:bg-gray-50"
                :class="{
                  'bg-green-400/10 font-bold':
                    distribution.id === currentDistributionId,
                }"
                :aria-current="
                  distribution.id === currentDistributionId ? 'true' : undefined
                "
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
                          pickLocalized(tool.detail, language)?.title ??
                          tool.id,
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
        </li>
        <li v-if="visibleDatasets.length === 0" class="px-3 py-2 text-dialog">
          {{ t('catalog.picker.noResults') }}
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import IconArrowDown from '@/components/svg/IconArrowDown.vue';
import { useUserSettings } from '../../user/userSettings';
import { catalogDistributionUrl } from '../catalogApi';
import { DatasetOption } from '../datasetOptions';
import { openDistribution } from '../openDistribution';
import { pickLocalized } from '../localized';
import { fillToolUrl } from '../toolLinks';
import { useDatasetOptions } from '../useDatasetOptions';
import { revealInList } from './revealInList';

const props = defineProps<{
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
const list = useTemplateRef<HTMLElement>('list');

const visibleDatasets = computed(() => {
  const term = searchTerm.value.trim().toLowerCase();
  return options.value.filter(({ title }) =>
    title.toLowerCase().includes(term)
  );
});

// A dataset with one openable distribution opens it at once; one with
// several expands in place
const isGroup = (dataset: DatasetOption) => dataset.openable.length > 1;

// The dataset of the page starts expanded until the person picks another
const picked = ref<{ id?: string }>();
const expandedId = computed(
  () => (picked.value ?? { id: props.currentDatasetId }).id
);
const isExpanded = (dataset: DatasetOption) =>
  isGroup(dataset) && dataset.id === expandedId.value;

const isCurrentOpenedDirectly = (dataset: DatasetOption) =>
  !isGroup(dataset) && dataset.id === props.currentDatasetId;

// The deepest current item: the distribution when its dataset is expanded
const revealCurrent = () => {
  const current = list.value?.querySelectorAll<HTMLElement>(
    '[aria-current="true"]'
  );
  const target = current?.item(current.length - 1);
  if (list.value != null && target != null) {
    revealInList(list.value, target, 'center');
  }
};

watch(list, revealCurrent, { flush: 'post' });

const open = (distributionId: string) => {
  openDistribution(queryClient, router, distributionId);
  emit('opened', distributionId);
};

const pickDataset = async (dataset: DatasetOption, event: MouseEvent) => {
  if (!isGroup(dataset)) {
    open(dataset.openable[0].id);
    return;
  }
  const group = (event.currentTarget as HTMLElement).closest('li');
  picked.value = { id: isExpanded(dataset) ? undefined : dataset.id };
  await nextTick();
  if (list.value != null && group != null && isExpanded(dataset)) {
    revealInList(list.value, group, 'nearest');
  }
};
</script>
