<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex-1">
    <table
      :id="id"
      :class="[
        'data-table w-full',
        layout === 'fixed' ? 'table-fixed' : 'table-auto',
        'border-separate border-spacing-0',
      ]"
      :data-test="id"
    >
      <slot></slot>
    </table>
  </div>
</template>

<script setup lang="ts">
import { randomId } from '../utils/random';
import type { TableLayout } from './types';

// 'fixed' gives each column the width of its col; 'content' sizes the
// columns to what they hold, a col's width being the least a column takes
withDefaults(defineProps<{ id?: string; layout?: TableLayout }>(), {
  id: randomId(),
  layout: 'fixed',
});
</script>

<style scoped>
@reference '@/index.css';

.data-table :deep(th),
.data-table :deep(td) {
  @apply border;
}
.data-table :deep(tbody tr) {
  @apply align-top;
}
</style>
