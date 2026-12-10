<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The way back from a drill-in: an arrow and a breadcrumb to the list -->
<template>
  <div
    class="flex items-center gap-1 border-b border-gray-250 px-2 py-1.5 text-sm"
    data-test="drill-crumb"
  >
    <button
      type="button"
      class="flex size-8 shrink-0 items-center justify-center rounded-sm hover:bg-gray-100"
      :aria-label="t('timeseries.charts.add.back', { level })"
      data-test="drill-back"
      data-tour="drill-back"
      @click="emit('back')"
    >
      <ChevronRight class="size-3 rotate-180" aria-hidden="true" />
    </button>
    <nav :aria-label="t('timeseries.charts.add.breadcrumb')" class="min-w-0">
      <ol class="flex flex-wrap items-center gap-1.5">
        <li>
          <button
            type="button"
            class="text-green-500 underline"
            @click="emit('back')"
          >
            {{ level }}
          </button>
        </li>
        <li aria-hidden="true" class="text-gray-600">›</li>
        <li aria-current="page" class="min-w-0 font-semibold break-words">
          {{ current }}
        </li>
      </ol>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ChevronRight from '@/components/svg/ChevronRight.vue';

defineProps<{ level: string; current: string }>();

const emit = defineEmits<{ back: [] }>();

const { t } = useI18n();
</script>
