<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A search box whose text applies itself shortly after typing stops, or at
once on Enter; the applied text lives in the address. Esc empties it, and
reaches the panel only from an empty box -->
<template>
  <form role="search" @submit.prevent="apply">
    <input
      ref="input"
      v-model="draft"
      type="search"
      class="h-10 w-full rounded-sm border border-gray-400 bg-white px-3 text-base focus:border-green-500 focus:ring-transparent"
      :placeholder="label"
      :aria-label="label"
      autocomplete="off"
      :data-test="dataTest"
      @keydown.esc="clear"
    />
  </form>
</template>

<script setup lang="ts">
import { watchDebounced } from '@vueuse/core';
import { ref, useTemplateRef, watch } from 'vue';

const props = withDefaults(
  defineProps<{ modelValue?: string; label: string; dataTest?: string }>(),
  { modelValue: undefined, dataTest: undefined }
);

const emit = defineEmits<{ 'update:modelValue': [text: string | undefined] }>();

// Long enough to skip a request per keystroke, short enough to feel live
const APPLY_AFTER_MS = 300;

const draft = ref(props.modelValue ?? '');

watch(
  () => props.modelValue,
  (text) => {
    if ((text ?? '') !== draft.value.trim()) draft.value = text ?? '';
  }
);

const apply = () => {
  const text = draft.value.trim() || undefined;
  if (text !== props.modelValue) emit('update:modelValue', text);
};

watchDebounced(draft, apply, { debounce: APPLY_AFTER_MS });

const input = useTemplateRef<HTMLInputElement>('input');
defineExpose({ focus: () => input.value?.focus() });

const clear = (event: KeyboardEvent) => {
  if (draft.value === '' && props.modelValue == null) return;
  event.stopPropagation();
  event.preventDefault();
  draft.value = '';
  apply();
};
</script>
