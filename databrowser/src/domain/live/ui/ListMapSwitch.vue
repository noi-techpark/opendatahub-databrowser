<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Which half a phone shows of a table beside a map; a desktop shows both -->
<template>
  <div
    role="group"
    :aria-label="t('live.mode.label')"
    class="flex shrink-0 gap-1 md:hidden"
    data-test="live-mode"
    data-tour="live-mode"
  >
    <ButtonCustom
      v-for="option in modes"
      :key="option"
      :variant="option === mode ? Variant.solid : Variant.ghost"
      :size="Size.xs"
      class="flex h-6 items-center px-3 py-1"
      :aria-pressed="option === mode"
      @click="emit('update:mode', option)"
    >
      {{ t(`live.mode.${option}`) }}
    </ButtonCustom>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';

defineProps<{ mode: 'list' | 'map' }>();

const emit = defineEmits<{ 'update:mode': ['list' | 'map'] }>();

const { t } = useI18n();

const modes = ['list', 'map'] as const;
</script>
