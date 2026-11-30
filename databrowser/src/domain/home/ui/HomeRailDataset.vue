<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <li
    class="border-t border-gray-250"
    :data-test="`home-dataset-${dataset.id}`"
  >
    <div
      class="flex items-center hover:bg-green-400/10"
      :class="{ 'bg-green-400/20': revealed === '' }"
      :data-revealed="revealed === '' ? 'true' : undefined"
    >
      <button
        type="button"
        class="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left"
        :aria-expanded="open"
        :aria-controls="listId"
        :data-test="`home-expand-${dataset.id}`"
        @click="emit('update:open', !open)"
      >
        <ArrowLine
          class="h-3 w-2 shrink-0 text-green-400 transition-transform"
          :class="open ? 'rotate-90' : ''"
          aria-hidden="true"
        />
        <span class="min-w-0 flex-1">
          <span class="block truncate font-semibold">
            {{ title }}
          </span>
          <span :id="countId" class="block truncate text-sm text-gray-700">
            {{
              t(
                'home.rail.distributions',
                { count: distributions.length, shown: onCount },
                distributions.length
              )
            }}
          </span>
        </span>
      </button>
      <div class="flex shrink-0 items-center pr-4 pl-3">
        <!-- A 44 px hit area around the 20 px switch -->
        <ToggleCustom
          class="after:absolute after:-inset-3 after:content-['']"
          :model-value="state !== 'off'"
          :active-border-class="
            state === 'partial' ? 'border-gray-600' : 'border-green-400'
          "
          :active-bg-class="
            state === 'partial' ? 'bg-gray-600' : 'bg-green-400'
          "
          inactive-border-class="border-gray-400"
          inactive-bg-class="bg-gray-400"
          :aria-label="t('home.rail.showDataset', { title })"
          :aria-describedby="countId"
          :data-test="`home-toggle-dataset-${dataset.id}`"
          @update:model-value="setAll"
        />
      </div>
    </div>
    <ul v-show="open" :id="listId">
      <HomeRailDistribution
        v-for="distribution in distributions"
        :key="distribution.id"
        :distribution="distribution"
        :language="language"
        :mappable="mappable.has(distribution.id)"
        :on="enabled.has(distribution.id)"
        :live="liveIds.has(distribution.id)"
        :revealed="revealed === distribution.id"
        :color="colors[distribution.id]"
        @toggle="setOne(distribution.id, $event)"
      />
    </ul>
  </li>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ArrowLine from '@/components/svg/ArrowLine.vue';
import ToggleCustom from '@/components/toggle/ToggleCustom.vue';
import { pickLocalized } from '../../catalog/localized';
import type { DatasetSummary, DistributionSummary } from '../../catalog/types';
import { datasetToggleState, toggleDataset } from '../rail';
import HomeRailDistribution from './HomeRailDistribution.vue';

const props = defineProps<{
  dataset: DatasetSummary;
  distributions: DistributionSummary[];
  mappable: ReadonlySet<string>;
  /** The distribution the rail was asked to show, '' for the dataset itself, null for neither. */
  revealed: string | null;
  enabled: ReadonlySet<string>;
  liveIds: ReadonlySet<string>;
  colors: Record<string, string>;
  language: string;
  open: boolean;
}>();

const emit = defineEmits<{
  'update:open': [open: boolean];
  'update:enabled': [enabled: Set<string>];
}>();

const { t } = useI18n();

const listId = useId();

const countId = useId();

const title = computed(
  () =>
    pickLocalized(props.dataset.detail, props.language)?.title ??
    props.dataset.id
);

const drawn = computed(() =>
  props.distributions.filter((d) => props.mappable.has(d.id))
);

const state = computed(() => datasetToggleState(drawn.value, props.enabled));

const onCount = computed(
  () => drawn.value.filter((d) => props.enabled.has(d.id)).length
);

// A partly shown dataset reads as on, so its switch turns it off
const setAll = (on: boolean) =>
  emit('update:enabled', toggleDataset(drawn.value, props.enabled, on));

function setOne(id: string, on: boolean) {
  const next = new Set(props.enabled);
  if (on) next.add(id);
  else next.delete(id);
  emit('update:enabled', next);
}
</script>
