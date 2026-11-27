<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <section :aria-label="t('home.rail.title')" data-test="home-rail">
    <div class="flex flex-col gap-1 px-4 pt-3 pb-3">
      <label :for="categoryId" class="text-sm text-gray-700">
        {{ t('home.rail.category') }}
      </label>
      <SelectCustom
        :id="categoryId"
        v-model="category"
        :options="categoryOptions"
      />
    </div>
    <ul>
      <HomeRailDataset
        v-for="dataset in shown"
        :key="dataset.id"
        :dataset="dataset"
        :distributions="mappable.get(dataset.id)!"
        :enabled="enabled"
        :live-ids="liveIds"
        :colors="colors"
        :language="language"
        :open="open.includes(dataset.id)"
        @update:open="setOpen(dataset.id, $event)"
        @update:enabled="emit('update:enabled', $event)"
      />
    </ul>
    <p v-if="!shown.length" class="px-4 py-3 text-sm text-gray-700">
      {{ t('home.rail.noDataset') }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import SelectCustom from '@/components/select/SelectCustom.vue';
import type { DatasetSummary, DistributionSummary } from '../../catalog/types';
import {
  categories,
  categoryLabelKey,
  datasetsInCategory,
  mappableDistributions,
} from '../rail';
import HomeRailDataset from './HomeRailDataset.vue';

const props = defineProps<{
  datasets: DatasetSummary[];
  distributions: DistributionSummary[];
  enabled: ReadonlySet<string>;
  liveIds: ReadonlySet<string>;
  colors: Record<string, string>;
  language: string;
}>();

const emit = defineEmits<{ 'update:enabled': [enabled: Set<string>] }>();

/** The category shown; empty for every category. */
const category = defineModel<string>('category', { required: true });

/** Ids of the datasets whose distributions are listed. */
const open = defineModel<string[]>('open', { required: true });

const { t } = useI18n();

const categoryId = useId();

const mappable = computed(
  () =>
    new Map(
      props.datasets.map((d) => [
        d.id,
        mappableDistributions(d.id, props.distributions, props.datasets),
      ])
    )
);

const withMap = computed(() =>
  props.datasets.filter((d) => mappable.value.get(d.id)!.length)
);

const shown = computed(() =>
  datasetsInCategory(withMap.value, category.value || undefined)
);

const categoryOptions = computed(() => [
  { value: '', label: t('home.rail.allCategories') },
  ...categories(withMap.value).map((value) => ({
    value,
    label: t(categoryLabelKey(value)),
  })),
]);

const setOpen = (id: string, on: boolean) =>
  (open.value = on ? [...open.value, id] : open.value.filter((o) => o !== id));
</script>
