<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A dataset in the selector: its title, its nature and its id, the
parts a search found marked. One the databrowser cannot open is dimmed and
offers the tools that can, and the catalog -->
<template>
  <div
    v-if="option.unavailable != null"
    :id="domId"
    role="treeitem"
    :aria-level="nested ? 2 : 1"
    aria-disabled="true"
    class="flex flex-col gap-0.5 py-2 pr-3 text-dialog"
    :class="nested ? 'pl-6' : 'pl-3'"
    :data-test="`catalog-dataset-disabled-${option.id}`"
  >
    <HighlightedText :text="option.title" :words="words" :skip="descriptors" />
    <span class="text-sm">
      {{ natureLabel }} · {{ t(unavailableMessage(option.unavailable)) }}
    </span>
    <span class="flex flex-wrap gap-x-3 text-sm">
      <a
        v-for="tool in option.tools"
        :key="tool.id"
        class="underline"
        :href="fillToolUrl(tool.urlTemplate, option.summary)"
      >
        {{
          t('catalog.picker.openIn', {
            tool: pickLocalized(tool.detail, language)?.title ?? tool.id,
          })
        }}
      </a>
      <a class="underline" :href="catalogDatasetUrl(option.id)">
        {{ t('catalog.picker.openInCatalog') }}
      </a>
    </span>
  </div>
  <div
    v-else
    :id="domId"
    role="treeitem"
    :aria-level="nested ? 2 : 1"
    :aria-selected="current"
    :aria-current="current ? 'true' : undefined"
    class="flex cursor-pointer items-center gap-2 border-l-4 py-2 pr-3"
    :class="[
      nested ? 'pl-6' : 'pl-3',
      active ? 'border-green-500 bg-gray-50' : 'border-transparent',
      { 'hover:bg-gray-50': !active },
    ]"
    :data-test="`catalog-dataset-option-${option.id}`"
    :data-tour="`dataset-option-${option.id}`"
    @click="emit('open')"
  >
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="flex flex-wrap items-center gap-x-2">
        <HighlightedText
          :text="option.title"
          :words="words"
          :skip="descriptors"
          :class="{ 'font-semibold': current }"
        />
        <TagCustom
          v-if="option.deprecated"
          type="yellow"
          size="xs"
          :text="t('catalog.picker.deprecated')"
        />
      </span>
      <span class="flex flex-wrap items-center gap-x-2 text-xs text-dialog">
        <span class="inline-flex items-center gap-1"
          ><NatureDot :nature="option.nature" />{{ natureLabel }}</span
        >
        <span class="font-mono break-all">{{ option.id }}</span>
      </span>
    </span>
    <span
      v-if="context"
      class="max-w-[35%] shrink-0 truncate text-xs text-dialog"
      >{{ context }}</span
    >
    <IconCheck
      v-if="current"
      class="size-4 shrink-0 text-green-500"
      aria-hidden="true"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import IconCheck from '@/components/svg/IconCheck.vue';
import TagCustom from '@/components/tag/TagCustom.vue';
import HighlightedText from '@/components/text/HighlightedText.vue';
import { useUserSettings } from '../../user/userSettings';
import { catalogDatasetUrl } from '../catalogApi';
import {
  unavailableMessage,
  type CatalogDatasetOption,
} from '../collectionOptions';
import { descriptorWords } from '../catalogDatasetMatch';
import { pickLocalized } from '../localized';
import { fillToolUrl } from '../toolLinks';
import NatureDot from './NatureDot.vue';

const props = withDefaults(
  defineProps<{
    option: CatalogDatasetOption;
    words: readonly string[];
    domId?: string;
    nested?: boolean;
    active?: boolean;
    current?: boolean;
    // The collection it belongs to, named where the row stands outside it
    context?: string;
  }>(),
  {
    domId: undefined,
    nested: false,
    active: false,
    current: false,
    context: undefined,
  }
);

const emit = defineEmits<{ open: [] }>();

const { t } = useI18n();

const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

const descriptors = computed(() => descriptorWords(props.option));

const natureLabel = computed(() =>
  t(`catalog.picker.nature.${props.option.nature}`)
);
</script>
