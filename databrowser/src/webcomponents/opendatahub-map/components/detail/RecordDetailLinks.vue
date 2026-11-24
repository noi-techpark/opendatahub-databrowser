<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <template v-if="recordActions.length > 0">
    <div>
      <span class="text-sm font-semibold">{{ t('recordSpecific') }}</span>
      <div class="flex flex-wrap items-center gap-3">
        <a
          v-for="action in recordActions"
          :key="action.source.kind + action.url"
          :href="action.url"
          :title="action.title"
          target="_blank"
          rel="noopener"
          button-link
          class="inline-flex items-center gap-2 rounded-sm border border-lightgray px-3 py-1 leading-tight text-green-500 no-underline hover:border-green-400 hover:bg-green-400/10 focus-visible:border-green-400 focus-visible:bg-green-400/10 focus-visible:text-green-500 focus-visible:outline-hidden"
          @click.prevent="emit('action', action.source)"
        >
          <MapIcon
            :name="action.source.kind === 'api' ? 'code' : 'eye'"
            class="grow stroke-current"
          />
          <span class="text-xs uppercase">{{ action.label }}</span>
        </a>
      </div>
    </div>
  </template>
  <div v-if="datasetActions.length > 0">
    <span class="text-sm font-semibold">{{ t('datasetSpecific') }}</span>
    <div class="flex items-center gap-3">
      <div class="flex flex-col">
        <a
          v-for="action in datasetActions"
          :key="action.kind + action.url"
          :href="action.url"
          target="_blank"
          rel="noopener"
          class="rounded-sm text-green-500 underline"
          @click.prevent="emit('action', action)"
        >
          {{ action.label }}
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { DetailAction } from '../../lib/detail';
import { translate, type MessageKey } from '../../lib/i18n';
import type { Language } from '../../lib/types';
import MapIcon from '../MapIcon.vue';

const props = defineProps<{
  language: Language;
  actions: DetailAction[];
  datasetActions: DetailAction[];
}>();

const emit = defineEmits<{ action: [action: DetailAction] }>();

const t = (key: MessageKey) => translate(props.language, key);

// The record's own buttons: one per tool, then the raw record in the API.
const recordActions = computed(() =>
  props.actions.map((action) => ({
    url: action.url,
    label: action.label,
    title: action.kind === 'api' ? t('openApiTitle') : action.label,
    source: action,
  }))
);
</script>
