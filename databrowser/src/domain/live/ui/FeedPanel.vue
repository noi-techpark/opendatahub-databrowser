<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Feed view of a live distribution: what was asked, what came back and
the decoded answer, as the series page's JSON tab shows its request and
response -->
<template>
  <ContentAlignmentX class="flex flex-col gap-3 py-4" data-test="feed-panel">
    <h3 class="font-semibold">{{ t('live.feed.request') }}</h3>
    <code
      class="block rounded-sm bg-gray-50 p-3 font-mono text-sm break-all"
      data-test="feed-request"
      >GET {{ url }}</code
    >
    <div class="flex gap-2">
      <ButtonCustom
        :size="Size.xs"
        class="px-3 py-1.5"
        @click="write(url, 'url')"
      >
        {{ copied === 'url' ? t('live.feed.copied') : t('live.feed.copyUrl') }}
      </ButtonCustom>
      <ButtonExternalLink
        :href="url"
        variant="ghost"
        size="xs"
        class="px-3 py-1.5"
      >
        {{ t('live.feed.open') }}
      </ButtonExternalLink>
    </div>

    <template v-if="facts.length > 0">
      <h3 class="font-semibold">{{ t('live.feed.answer') }}</h3>
      <FactList :facts="facts" data-test="feed-facts" />
    </template>

    <slot />

    <div class="flex items-center gap-2">
      <h3 class="font-semibold">{{ t('live.feed.decoded') }}</h3>
      <ButtonCustom
        :size="Size.xs"
        class="ml-auto px-3 py-1.5"
        :disabled="tree == null"
        data-test="feed-copy"
        @click="write(JSON.stringify(tree, null, 2), 'tree')"
      >
        {{
          copied === 'tree' ? t('live.feed.copied') : t('live.feed.copyJson')
        }}
      </ButtonCustom>
    </div>
    <p v-if="tree == null" class="text-sm text-gray-700">
      {{ t('live.feed.nothing') }}
    </p>
    <ul
      v-else
      class="max-h-[60vh] overflow-auto rounded-sm border border-gray-300 bg-white p-3 font-mono text-xs"
      data-test="feed-tree"
    >
      <FeedTreeNode
        :name="rootName"
        path=""
        :value="tree"
        :depth="0"
        :open-depth="2"
      />
    </ul>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { useClipboard } from '@vueuse/core';
import { provide, reactive, ref } from 'vue';
import { openedNodes } from './feedTree';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import ButtonExternalLink from '@/components/button/ButtonExternalLink.vue';
import { Size } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import FactList from './FactList.vue';
import FeedTreeNode from './FeedTreeNode.vue';

withDefaults(
  defineProps<{
    url: string;
    facts?: { label: string; value: string }[];
    tree?: unknown;
    rootName: string;
  }>(),
  { tree: undefined, facts: () => [] }
);

const { t } = useI18n();

// A poll brings a new tree; the nodes a person opened or closed stay so
provide(openedNodes, reactive(new Map<string, boolean>()));

const { copy } = useClipboard();

const copied = ref<'url' | 'tree'>();

const write = async (text: string, what: 'url' | 'tree') => {
  await copy(text);
  copied.value = what;
  setTimeout(() => (copied.value = undefined), 1500);
};
</script>
