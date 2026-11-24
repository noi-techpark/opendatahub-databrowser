<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div ref="root" class="relative flex items-center">
    <div>
      <div>
        <button
          type="button"
          class="relative flex h-11 w-full items-center justify-between truncate rounded-sm border border-lightgray px-2 py-2 text-left leading-tight hover:border-green-400 hover:bg-green-400/10 @3xl:px-3"
          :class="open ? 'rounded-t' : 'rounded-sm'"
          aria-haspopup="listbox"
          :aria-expanded="open"
          :aria-label="label"
          @click="open = !open"
          @keydown.down.prevent="open = true"
        >
          <div class="flex items-center gap-1 @3xl:gap-2">
            <MapIcon name="language" class="size-4 shrink-0 text-green-400" />
            <div class="flex flex-col">
              <span class="hidden text-sm text-gray-950 @3xl:flex">
                {{ modelValue.toLocaleUpperCase() }}
              </span>
              <span class="hidden text-xs text-dialog @3xl:flex">
                {{ label }}
              </span>
            </div>
          </div>
          <span class="pointer-events-none flex items-center">
            <MapIcon
              :name="open ? 'arrowUp' : 'arrowDown'"
              class="size-5 stroke-current"
            />
          </span>
        </button>
        <div v-if="open" class="absolute top-full z-50 w-full min-w-full">
          <div class="w-fit border border-gray-300 ring-gray-400 @3xl:w-auto">
            <ul
              role="listbox"
              class="max-h-80 overflow-y-auto bg-white text-base focus-visible:outline-hidden"
              :aria-label="label"
            >
              <li
                v-for="language in languages"
                :key="language"
                role="option"
                :aria-selected="language === modelValue"
                class="relative cursor-pointer py-1 pr-8 pl-4 select-none hover:bg-green-500/10"
                :class="{
                  'bg-green-500/10 text-green-500': language === modelValue,
                }"
                @click="choose(language)"
              >
                <span
                  class="block"
                  :class="{ 'font-semibold': language === modelValue }"
                >
                  {{ language.toLocaleUpperCase() }}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { languages, type Language } from '../lib/types';
import MapIcon from './MapIcon.vue';

const modelValue = defineModel<Language>({ required: true });

defineProps<{ label: string }>();

const root = ref<HTMLElement>();
const open = ref(false);

function choose(language: Language) {
  modelValue.value = language;
  open.value = false;
}

// The shadow root retargets the event's target to the host, so the path decides.
function outside(event: Event) {
  if (open.value && root.value && !event.composedPath().includes(root.value))
    open.value = false;
}

onMounted(() => document.addEventListener('click', outside));
onBeforeUnmount(() => document.removeEventListener('click', outside));
</script>
