<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <li
    class="border-t border-gray-250 py-1 pr-4 pl-9"
    :class="{ 'bg-green-400/20': revealed }"
    :data-revealed="revealed ? 'true' : undefined"
    :data-test="`home-catalog-dataset-${catalogDataset.id}`"
  >
    <div class="flex min-h-11 items-center gap-3">
      <span
        class="size-3 shrink-0 rounded-full"
        :class="color ? '' : 'border border-gray-400'"
        :style="color ? { background: `rgb(var(--color-${color}))` } : {}"
        aria-hidden="true"
      ></span>
      <span :id="titleId" class="min-w-0 flex-1 truncate font-semibold">
        {{ title }}
      </span>
      <!-- A 44 px hit area around the 20 px switch -->
      <ToggleCustom
        v-if="mappable"
        class="after:absolute after:-inset-3 after:content-['']"
        :model-value="on"
        inactive-border-class="border-gray-400"
        inactive-bg-class="bg-gray-400"
        :aria-labelledby="titleId"
        :data-test="`home-toggle-${catalogDataset.id}`"
        :data-tour="`home-toggle-${catalogDataset.id}`"
        @update:model-value="emit('toggle', $event)"
      />
    </div>
    <div class="flex items-center gap-2 pl-6 text-sm text-gray-700">
      <span class="min-w-0 flex-1 truncate font-mono text-xs">
        {{ catalogDataset.id }}
      </span>
      <span
        v-if="!mappable"
        class="shrink-0 text-xs"
        data-test="home-not-on-map"
      >
        {{ t('home.rail.notOnMap') }}
      </span>
      <TagCustom
        v-if="live"
        type="green"
        size="xs"
        has-dot
        :text="t('home.rail.live')"
      />
      <InternalLink
        :to="computeCatalogTableLocation(catalogDataset.id)"
        class="flex min-h-9 shrink-0 items-center px-1 font-semibold"
        :aria-label="t('home.rail.openPageOf', { title })"
      >
        {{ t('home.rail.openPage') }}
      </InternalLink>
    </div>
  </li>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import InternalLink from '@/components/link/InternalLink.vue';
import TagCustom from '@/components/tag/TagCustom.vue';
import ToggleCustom from '@/components/toggle/ToggleCustom.vue';
import { computeCatalogTableLocation } from '../../catalog/catalogLocation';
import { pickLocalized } from '../../catalog/localized';
import type { CatalogDatasetSummary } from '../../catalog/types';

const props = withDefaults(
  defineProps<{
    catalogDataset: CatalogDatasetSummary;
    language: string;
    mappable: boolean;
    on: boolean;
    live: boolean;
    revealed?: boolean;
    color?: string;
  }>(),
  { color: undefined, revealed: false }
);

const emit = defineEmits<{ toggle: [on: boolean] }>();

const { t } = useI18n();

const titleId = useId();

const title = computed(
  () =>
    pickLocalized(props.catalogDataset.title, props.language) ??
    props.catalogDataset.id
);
</script>
