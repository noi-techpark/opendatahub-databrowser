<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The row above a table, one chip per filter that is set; removing a chip
clears its filter -->
<template>
  <ul
    v-if="chips.length > 0"
    class="flex flex-wrap gap-2 px-4 py-2"
    data-test="filter-chips"
  >
    <li
      v-for="chip in chips"
      :key="chip.id"
      class="flex max-w-full items-center gap-1 rounded-sm bg-gray-100 py-1 pr-1 pl-3 text-xs"
    >
      <span class="truncate" :title="chip.text">{{ chip.text }}</span>
      <button
        type="button"
        class="rounded-sm p-0.5 hover:bg-gray-250 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
        :aria-label="
          t('datasets.listView.filterChips.remove', { chip: chip.text })
        "
        @click="emit('clear', chip.id)"
      >
        <IconClose class="size-4" aria-hidden="true" />
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import IconClose from '@/components/svg/IconClose.vue';

defineProps<{ chips: { id: string; text: string }[] }>();

const emit = defineEmits<{ clear: [string] }>();

const { t } = useI18n();
</script>
