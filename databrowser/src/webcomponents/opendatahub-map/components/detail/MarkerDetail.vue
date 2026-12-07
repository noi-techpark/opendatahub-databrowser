<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex flex-col gap-2 wrap-break-word">
    <button
      v-if="view.canGoBack"
      type="button"
      class="self-start rounded-sm text-green-500 underline"
      @click="emit('back')"
    >
      {{ t('backToCluster') }}
    </button>
    <div v-for="row in view.rows" :key="row.key">
      <span class="text-sm font-semibold">{{ row.label }}: </span>
      {{ row.value }}
    </div>
    <RecordDetailLinks
      :language="language"
      :actions="view.recordActions"
      :collection-actions="view.collectionActions"
      @action="emit('action', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import type { DetailAction, DetailView } from '../../lib/detail';
import { translate, type MessageKey } from '../../lib/i18n';
import type { Language } from '../../lib/types';
import RecordDetailLinks from './RecordDetailLinks.vue';

const props = defineProps<{ view: DetailView; language: Language }>();

const emit = defineEmits<{
  back: [];
  action: [action: DetailAction];
}>();

const t = (key: MessageKey) => translate(props.language, key);
</script>
