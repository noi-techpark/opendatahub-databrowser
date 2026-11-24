<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex h-full flex-col gap-2 wrap-break-word">
    <template v-if="view.members.length > 0">
      <SearchInput
        v-model="searchTerm"
        :placeholder="t('searchPlaceholder')"
        :label="t('searchPlaceholder')"
        :clear-label="t('close')"
      />
      <div class="relative h-full">
        <div class="absolute h-full w-full">
          <div class="h-full overflow-y-auto">
            <div
              v-for="member in results"
              :key="member.index"
              class="truncate py-px"
            >
              <button
                type="button"
                class="max-w-full truncate rounded-sm text-left text-green-500 underline"
                :title="member.title"
                :lang="member.titleLang"
                @click="emit('member', member.index)"
              >
                {{ member.title }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
    <template v-else>
      <p>{{ t('clusterNoMembers') }}</p>
      <button
        v-if="view.canZoom"
        type="button"
        class="flex items-center justify-center gap-2 self-start rounded-sm border border-lightgray px-3 py-1 leading-tight text-green-500 hover:border-green-400 hover:bg-green-400/10"
        @click="emit('zoom')"
      >
        <span class="text-xs uppercase">{{ t('zoomIn') }}</span>
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import Fuse from 'fuse.js';
import { computed, ref } from 'vue';
import type { DetailView } from '../../lib/detail';
import { translate, type MessageKey } from '../../lib/i18n';
import type { Language } from '../../lib/types';
import SearchInput from '../SearchInput.vue';

const props = defineProps<{ view: DetailView; language: Language }>();

const emit = defineEmits<{
  member: [index: number];
  zoom: [];
}>();

const t = (key: MessageKey) => translate(props.language, key);

const searchTerm = ref('');

const sorted = computed(() =>
  props.view.members
    .map((member, index) => ({ ...member, index }))
    .sort((a, b) => a.title.localeCompare(b.title))
);

const results = computed(() => {
  const term = searchTerm.value.trim();
  if (!term) return sorted.value;
  const fuse = new Fuse(sorted.value, { keys: ['title'], threshold: 0.3 });
  return fuse.search(term).map((hit) => hit.item);
});
</script>
