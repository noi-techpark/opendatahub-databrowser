<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The checkbox of a group: checked, unchecked or mixed when some of the
group is selected. A button with the checkbox role, as a native checkbox has
no mixed state of its own to announce -->
<template>
  <button
    type="button"
    role="checkbox"
    :aria-checked="
      state === 'all' ? 'true' : state === 'some' ? 'mixed' : 'false'
    "
    :aria-label="label"
    :disabled="disabled"
    class="flex size-5 shrink-0 items-center justify-center rounded-sm border text-white disabled:opacity-50"
    :class="
      state === 'none'
        ? 'border-gray-600 bg-white'
        : 'border-green-500 bg-green-500'
    "
    data-test="group-checkbox"
    @click="emit('change', state !== 'all')"
  >
    <IconCheck v-if="state === 'all'" class="size-5" aria-hidden="true" />
    <span
      v-else-if="state === 'some'"
      class="h-0.5 w-2.5 bg-white"
      aria-hidden="true"
    ></span>
  </button>
</template>

<script setup lang="ts">
import IconCheck from '@/components/svg/IconCheck.vue';
import type { GroupCheck } from './selection';

withDefaults(
  defineProps<{ state: GroupCheck; label: string; disabled?: boolean }>(),
  { disabled: false }
);

const emit = defineEmits<{ change: [on: boolean] }>();
</script>
