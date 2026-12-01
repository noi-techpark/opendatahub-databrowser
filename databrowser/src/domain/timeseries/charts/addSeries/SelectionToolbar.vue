<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The actions over a level 2 list: the select buttons of the slot, Clear,
and how many of the series shown are selected -->
<template>
  <div class="flex flex-wrap items-center gap-2">
    <slot />
    <ToolButton
      :disabled="selected === 0"
      data-test="clear-shown"
      @click="emit('clear')"
    >
      {{ t('timeseries.charts.add.clear') }}
    </ToolButton>
    <span class="ml-auto text-xs text-gray-700" data-test="selected-of">{{
      t('timeseries.charts.add.selectedOf', { selected, count })
    }}</span>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ToolButton from './ToolButton.vue';

defineProps<{ selected: number; count: number }>();

const emit = defineEmits<{ clear: [] }>();

const { t } = useI18n();
</script>
