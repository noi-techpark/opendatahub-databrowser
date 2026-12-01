<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A list of options too long to scroll through: type to narrow it by label
or detail, then choose. The input shows the chosen option while it is closed. -->
<template>
  <Combobox :model-value="modelValue" nullable @update:model-value="choose">
    <div class="relative w-full" data-test="select-combobox">
      <IconSearch
        class="pointer-events-none absolute inset-y-0 left-2 my-auto size-5 text-green-400"
        aria-hidden="true"
      />
      <ComboboxInput
        :id="id"
        class="h-10 w-full truncate rounded-sm border border-gray-400 bg-white py-1 pr-9 pl-9 text-sm text-black focus:border-green-500 focus:ring-transparent"
        :display-value="(value) => labelOf(value as string | undefined)"
        :placeholder="placeholder"
        :aria-label="label"
        autocomplete="off"
        spellcheck="false"
        @focus="($event.target as HTMLInputElement).select()"
        @change="query = ($event.target as HTMLInputElement).value"
      />
      <ComboboxButton
        class="absolute inset-y-0 right-0 flex items-center pr-2"
        :aria-label="label"
      >
        <IconStrokedArrowDown
          class="size-5 stroke-current"
          aria-hidden="true"
        />
      </ComboboxButton>
      <ComboboxOptions
        class="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-sm border border-gray-300 bg-white text-sm shadow-lg focus-visible:outline-hidden"
        :class="optionsClass"
      >
        <li
          v-if="shown.length === 0"
          class="cursor-default px-3 py-2 text-gray-700 select-none"
        >
          {{ noResults }}
        </li>
        <ComboboxOption
          v-for="option in shown"
          :key="option.value"
          v-slot="{ active, selected }"
          :value="option.value"
          as="template"
        >
          <li
            class="flex cursor-pointer items-baseline gap-3 px-3 py-1.5 select-none"
            :class="{
              'bg-green-500/10': active || selected,
              'text-green-500': selected,
            }"
            :data-test="`option-${option.value}`"
          >
            <span class="min-w-0 flex-1">
              <span class="block" :class="{ 'font-semibold': selected }">{{
                option.label
              }}</span>
              <span
                v-if="option.detail"
                class="block truncate font-mono text-xs text-gray-700"
                >{{ option.detail }}</span
              >
            </span>
            <span v-if="option.hint" class="shrink-0 text-xs text-gray-700">{{
              option.hint
            }}</span>
          </li>
        </ComboboxOption>
      </ComboboxOptions>
    </div>
  </Combobox>
</template>

<script setup lang="ts">
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from '@headlessui/vue';
import { computed, ref } from 'vue';
import IconSearch from '../svg/IconSearch.vue';
import IconStrokedArrowDown from '../svg/IconStrokedArrowDown.vue';
import { filterOptions, type ComboboxOption as Option } from './filterOptions';

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    options: readonly Option[];
    // The accessible name of the input and of its button
    label: string;
    id?: string;
    placeholder?: string;
    noResults: string;
    // Extra classes of the list, such as its width
    optionsClass?: string;
  }>(),
  {
    modelValue: undefined,
    id: undefined,
    placeholder: undefined,
    optionsClass: '',
  }
);

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const query = ref('');

const shown = computed(() => filterOptions(props.options, query.value));

const labelOf = (value: string | undefined) =>
  props.options.find((option) => option.value === value)?.label ?? '';

const choose = (value: string | null) => {
  query.value = '';
  if (value != null) emit('update:modelValue', value);
};
</script>
