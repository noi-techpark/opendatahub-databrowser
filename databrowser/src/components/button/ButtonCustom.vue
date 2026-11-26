<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <component
    :is="href ? 'a' : 'button'"
    :class="[className, { relative: indicator, 'no-underline': href }]"
    :href="href"
    :disabled="href ? undefined : disabled"
    :aria-disabled="unavailable ? 'true' : undefined"
    button-custom
  >
    <div
      v-if="indicator"
      class="absolute top-2 right-2 h-1.5 w-1.5 rounded-sm bg-green-500"
    ></div>
    <slot></slot>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { computeButtonClasses } from './styles';
import { Size, Tone, Variant } from './types';

const props = withDefaults(
  defineProps<{
    variant?: string;
    size?: string;
    tone?: string;
    disabled?: boolean;
    active?: boolean;
    indicator?: boolean;
    href?: string;
    // Looks disabled and is announced as such, but stays focusable so that
    // its explanation can be reached
    unavailable?: boolean;
  }>(),
  {
    variant: Variant.solid,
    size: Size.md,
    tone: Tone.primary,
    disabled: false,
    active: false,
    indicator: false,
    href: undefined,
    unavailable: false,
  }
);

const className = computed(() => {
  const variant = props.variant as Variant;
  const tone = props.tone as Tone;
  const size = props.size as Size;
  return computeButtonClasses({
    variant,
    tone,
    size,
    disabled: props.disabled || props.unavailable,
    active: props.active,
  });
});
</script>
