<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One field of a toolbox form: its label, the control in the slot, which
takes the field's id and the id of its hint, and the hint below -->
<template>
  <div class="flex flex-col gap-1">
    <label :for="id" :class="labelClass">{{ label }}</label>
    <slot :id="id" :hint-id="hint == null ? undefined : hintId" />
    <span v-if="hint != null" :id="hintId" class="text-xs text-gray-700">
      {{ hint }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { randomId } from '@/components/utils/random';

const props = withDefaults(
  defineProps<{
    label: string;
    hint?: string;
    // A field among several of one filter carries a smaller label
    secondary?: boolean;
  }>(),
  { hint: undefined, secondary: false }
);

const id = randomId();
const hintId = `${id}-hint`;

const labelClass = computed(() =>
  props.secondary ? 'text-xs text-gray-700' : 'font-semibold'
);
</script>
