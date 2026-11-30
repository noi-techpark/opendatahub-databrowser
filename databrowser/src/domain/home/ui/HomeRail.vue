<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <section
    :aria-label="t('home.rail.title')"
    class="flex min-h-0 flex-1 flex-col"
    data-test="home-rail"
  >
    <div class="flex shrink-0 flex-col gap-1 px-4 pt-3 pb-3">
      <label :for="categoryId" class="text-sm text-gray-700">
        {{ t('home.rail.category') }}
      </label>
      <SelectCustom
        :id="categoryId"
        v-model="category"
        :options="categoryOptions"
      />
    </div>
    <ul ref="list" class="min-h-0 flex-1 overflow-y-auto">
      <HomeRailDataset
        v-for="dataset in shown"
        :key="dataset.id"
        :dataset="dataset"
        :distributions="members.get(dataset.id)!.distributions"
        :mappable="members.get(dataset.id)!.mappable"
        :revealed="
          reveal?.datasetId === dataset.id
            ? (reveal.distributionId ?? '')
            : null
        "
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
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import SelectCustom from '@/components/select/SelectCustom.vue';
import type { DatasetSummary, DistributionSummary } from '../../catalog/types';
import { revealInList } from '../../catalog/ui/revealInList';
import {
  categories,
  categoryLabelKey,
  datasetsInCategory,
  railMembers,
  type RailReveal,
} from '../rail';
import HomeRailDataset from './HomeRailDataset.vue';

const props = defineProps<{
  datasets: DatasetSummary[];
  distributions: DistributionSummary[];
  enabled: ReadonlySet<string>;
  liveIds: ReadonlySet<string>;
  colors: Record<string, string>;
  language: string;
  /** What the page asked the rail to show; a new object scrolls to it again. */
  reveal?: RailReveal;
}>();

const emit = defineEmits<{ 'update:enabled': [enabled: Set<string>] }>();

/** The category shown; empty for every category. */
const category = defineModel<string>('category', { required: true });

/** Ids of the datasets whose distributions are listed. */
const open = defineModel<string[]>('open', { required: true });

const { t } = useI18n();

const categoryId = useId();

const list = useTemplateRef<HTMLElement>('list');

const members = computed(
  () =>
    new Map(
      props.datasets.map((d) => [
        d.id,
        railMembers(d.id, props.distributions, props.datasets, props.language),
      ])
    )
);

const withMap = computed(() =>
  props.datasets.filter((d) => members.value.get(d.id)!.mappable.size)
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

// The dataset opens with the reveal, so the row has its height before it is scrolled to
watch(
  () => props.reveal,
  async (reveal) => {
    if (reveal == null) return;
    if (!open.value.includes(reveal.datasetId)) setOpen(reveal.datasetId, true);
    await nextTick();
    const row = list.value?.querySelector<HTMLElement>(
      `[data-test="${
        reveal.distributionId
          ? `home-distribution-${reveal.distributionId}`
          : `home-dataset-${reveal.datasetId}`
      }"]`
    );
    if (list.value != null && row != null)
      revealInList(list.value, row, reveal.distributionId ? 'center' : 'start');
  },
  { flush: 'post' }
);

const setOpen = (id: string, on: boolean) =>
  (open.value = on ? [...open.value, id] : open.value.filter((o) => o !== id));
</script>
