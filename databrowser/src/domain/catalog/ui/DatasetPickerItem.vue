<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A distribution in the selector: its title, its nature and its id, the
parts a search found marked. One the databrowser cannot open is dimmed and
offers the tools that can, and the catalog -->
<template>
  <div
    v-if="option.unavailable != null"
    class="flex flex-col gap-0.5 py-2 pr-3 text-dialog"
    :class="nested ? 'pl-6' : 'pl-3'"
    :data-test="`distribution-disabled-${option.id}`"
  >
    <HighlightedText :text="option.title" :words="words" />
    <span class="text-sm">
      {{ natureLabel }} ·
      {{
        option.unavailable === 'unsupported-nature' ||
        option.unavailable === 'unsupported-format'
          ? t('catalog.picker.notSupportedYet')
          : t('catalog.picker.noView')
      }}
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
      <a class="underline" :href="catalogDistributionUrl(option.id)">
        {{ t('catalog.picker.openInCatalog') }}
      </a>
    </span>
  </div>
  <div
    v-else
    :id="domId"
    role="treeitem"
    :aria-level="nested ? 2 : 1"
    :aria-selected="active"
    :aria-current="current ? 'true' : undefined"
    class="flex cursor-pointer items-center gap-2 border-l-4 py-2 pr-3"
    :class="[
      nested ? 'pl-6' : 'pl-3',
      active ? 'border-green-500 bg-gray-50' : 'border-transparent',
      { 'hover:bg-gray-50': !active },
    ]"
    :data-test="`distribution-option-${option.id}`"
    @click="emit('open')"
  >
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="flex flex-wrap items-center gap-x-2">
        <HighlightedText
          :text="option.title"
          :words="words"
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
          ><span
            class="inline-block size-2"
            :class="
              option.nature === 'realtime'
                ? 'rounded-full bg-green-500'
                : 'bg-gray-400'
            "
            aria-hidden="true"
          ></span
          >{{ natureLabel }}</span
        >
        <HighlightedText
          :text="option.id"
          :words="words"
          class="font-mono break-all"
        />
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
import { catalogDistributionUrl } from '../catalogApi';
import type { DistributionOption } from '../datasetOptions';
import { pickLocalized } from '../localized';
import { fillToolUrl } from '../toolLinks';

const props = withDefaults(
  defineProps<{
    option: DistributionOption;
    words: readonly string[];
    domId?: string;
    nested?: boolean;
    active?: boolean;
    current?: boolean;
    // The dataset it belongs to, named where the row stands outside it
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

const natureLabel = computed(() =>
  t(`catalog.picker.nature.${props.option.nature}`)
);
</script>
