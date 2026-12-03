<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    class="relative overflow-hidden rounded-md border border-gray-300 bg-white shadow-lg"
  >
    <div class="absolute top-2 right-2 flex gap-1">
      <ButtonCustom
        variant="ghost"
        size="xs"
        class="flex size-6 items-center justify-center bg-white shadow-sm"
        :title="
          copied
            ? t('components.jsonViewer.copied')
            : t('components.jsonViewer.copyJson')
        "
        @click="copy(JSON.stringify(data, null, 2))"
      >
        <IconCopy v-if="!copied" class="size-3.5" />
        <IconCheck v-else class="size-3.5" />
      </ButtonCustom>
      <ButtonCustom
        variant="ghost"
        size="xs"
        class="flex size-6 items-center justify-center bg-white shadow-sm"
        :title="t('components.jsonViewer.openFullscreen')"
        @click="emit('expand')"
      >
        <IconExpand class="size-3 text-green-400" />
      </ButtonCustom>
    </div>
    <div
      class="max-h-[60vh] overflow-x-hidden overflow-y-auto p-3 pr-16 font-mono text-xs leading-snug"
      :class="{ '[scrollbar-width:none]': !hasScrolled }"
      @scroll.passive="hasScrolled = true"
    >
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div
        v-for="(line, index) in lines"
        :key="index"
        class="truncate whitespace-pre"
        v-html="line"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watchEffect } from 'vue';
import { useClipboard } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '../../../../../components/button/ButtonCustom.vue';
import IconCheck from '../../../../../components/svg/IconCheck.vue';
import IconCopy from '../../../../../components/svg/IconCopy.vue';
import IconExpand from '../../../../../components/svg/IconExpand.vue';
import { colorizeJson } from './useJsonColorize';

const props = defineProps<{ data: unknown }>();

const emit = defineEmits<{ (e: 'expand'): void }>();

const MAX_LINES = 2000;

const { t } = useI18n();
const { copy, copied } = useClipboard();

const lines = ref<string[]>([]);
const hasScrolled = ref(false);

watchEffect(async () => {
  const text = JSON.stringify(props.data, null, 2)
    .split('\n')
    .slice(0, MAX_LINES)
    .join('\n');
  lines.value = await colorizeJson(text);
});
</script>
