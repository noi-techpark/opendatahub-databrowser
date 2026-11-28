<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A linked record neither the map nor the index can place, with the way to
its page and a button that drops the link. The live region is there before its
text, or a screen reader may not read it -->
<template>
  <div role="status" class="max-w-full">
    <p
      v-if="show"
      class="pointer-events-auto flex max-w-full flex-wrap items-center gap-x-3 rounded-sm bg-hint-warning-secondary px-3 py-1.5 text-sm text-hint-warning"
      data-test="home-selection-unavailable"
    >
      {{ t('home.selection.unavailable') }}
      <InternalLink
        v-if="open"
        :to="open.location"
        class="min-h-9 content-center font-semibold"
      >
        {{ t(`home.selection.${open.label}`) }}
      </InternalLink>
      <button
        type="button"
        class="ml-auto flex size-9 items-center justify-center rounded-sm hover:bg-white/60"
        :aria-label="t('home.selection.clear')"
        data-test="home-selection-clear"
        @click="emit('clear')"
      >
        <IconClose class="size-4" aria-hidden="true" />
      </button>
    </p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { RouteLocationRaw } from 'vue-router';
import InternalLink from '@/components/link/InternalLink.vue';
import IconClose from '@/components/svg/IconClose.vue';

defineProps<{
  show: boolean;
  open?: { location: RouteLocationRaw; label: string };
}>();

const emit = defineEmits<{ clear: [] }>();

const { t } = useI18n();
</script>
