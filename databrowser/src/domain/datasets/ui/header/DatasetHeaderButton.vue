<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="relative z-9 flex items-center" :title="title ?? undefined">
    <ButtonCustom
      size="xs"
      variant="ghost"
      :disabled="disabled"
      :unavailable="unavailable"
      :aria-label="ariaLabel ?? (narrow ? label : undefined)"
      :aria-describedby="description ? descriptionId : undefined"
      :active="active"
      :href="href ?? undefined"
      :target="href ? target : undefined"
      :rel="href && target === '_blank' ? 'noopener' : undefined"
      class="flex h-11 items-center justify-center px-2 text-center text-base"
      @click="emit('click')"
    >
      <component :is="icon" v-if="icon" class="mx-1.5 size-4 text-green-400" />
      <span class="ml-1 hidden text-gray-950 md:flex">{{ label }}</span>

      <span
        v-if="hasBullet"
        class="absolute top-2 right-3 h-1 w-1 rounded-full bg-green-700"
      ></span>
    </ButtonCustom>
    <span
      v-if="description"
      :id="descriptionId"
      class="sr-only md:not-sr-only md:pr-2 md:text-caption md:text-ink-muted"
    >
      {{ description }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { useId, type Component } from 'vue';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { useNarrowScreen } from '@/components/utils/useNarrowScreen';

withDefaults(
  defineProps<{
    label: string | null;
    active?: boolean;
    disabled?: boolean;
    hasBullet?: boolean;
    icon?: Component | null;
    href?: string | null;
    target?: string;
    title?: string | null;
    ariaLabel?: string | null;
    unavailable?: boolean;
    description?: string | null;
  }>(),
  {
    active: false,
    disabled: false,
    icon: null,
    href: null,
    target: '_blank',
    title: null,
    ariaLabel: null,
    unavailable: false,
    description: null,
  }
);

const descriptionId = useId();

// Below md the label is hidden, so a phone's screen reader hears it this way
const narrow = useNarrowScreen();

const emit = defineEmits<{
  (e: 'click'): void;
}>();
</script>
