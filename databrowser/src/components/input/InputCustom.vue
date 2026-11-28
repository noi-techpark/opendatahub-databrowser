<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    class="relative"
    :class="[
      hasLabelTop
        ? 'flex flex-col items-start gap-1'
        : 'flex items-center gap-3',
      disabled ? 'pointer-events-none opacity-50' : '',
    ]"
  >
    <label v-if="hasLabel" :for="id">{{ label }}</label>
    <input
      :id="id"
      ref="inputRef"
      v-model="text"
      class="rounded-sm border border-gray-400 p-2 text-black focus:border-green-500 focus:ring-transparent"
      :class="[inputClasses, deletable ? 'pr-10' : '']"
      :placeholder="placeholder"
      :disabled="disabled"
      :type="type"
      :min="min"
      :max="max"
      :inputmode="inputmode"
      :aria-describedby="describedBy"
    />

    <span v-if="label != null" class="ml-3 font-semibold"></span>
    <div
      v-if="type === 'search' && !text"
      class="absolute right-0 flex h-full w-12 items-center justify-center"
    >
      <IconSearch class="size-5 text-green-400" />
    </div>
    <div
      v-if="deletable"
      class="absolute right-0 flex h-full w-10 items-center justify-center"
    >
      <button
        class="rounded-sm p-1 text-green-500"
        :class="{ hidden: String(text).length === 0 }"
        @click="onDelete"
      >
        <IconClose class="size-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import IconClose from '../svg/IconClose.vue';
import IconSearch from '../svg/IconSearch.vue';
import { randomId } from '../utils/random';
import { InputType } from './types';

const emit = defineEmits(['update:modelValue']);

const props = withDefaults(
  defineProps<{
    modelValue?: string | boolean | number;
    // Set when a label outside the input names it
    id?: string;
    // The id of the text that explains the input
    describedBy?: string;
    inputmode?: 'text' | 'numeric' | 'decimal' | 'search';
    label?: string;
    placeholder?: string;
    inputClasses?: string;
    focus?: boolean;
    deletable?: boolean;
    hasLabelTop?: boolean;
    disabled?: boolean;
    type?: InputType;
    min?: number;
    max?: number;
  }>(),
  {
    modelValue: undefined,
    id: () => randomId(),
    describedBy: undefined,
    inputmode: undefined,
    label: undefined,
    placeholder: undefined,
    inputClasses: undefined,
    type: undefined,
    min: undefined,
    max: undefined,
  }
);

const inputRef = ref();
onMounted(() => {
  if (props.focus === true) {
    setTimeout(() => inputRef.value.focus(), 500);
  }
});

const hasLabel = computed(() => props.label != null && props.label.length > 0);

const text = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

const onDelete = () => {
  text.value = '';
  inputRef.value.focus();
};
</script>

<style scoped>
@reference '@/index.css';

.has-error input {
  @apply border-error text-error;
}
</style>
