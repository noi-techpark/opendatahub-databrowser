<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Reads the next page; the API counts nothing, so it promises a page, not a total -->
<template>
  <button
    type="button"
    class="mx-4 my-2.5 h-9 w-[calc(100%-2rem)] rounded-sm border border-dashed border-gray-600 bg-white text-sm font-semibold text-green-500 hover:bg-gray-50 disabled:opacity-50"
    :disabled="busy"
    data-test="load-more"
    @click="emit('more')"
  >
    {{
      busy
        ? t('timeseries.charts.add.loading')
        : t('timeseries.charts.add.showMore', { count })
    }}
  </button>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

defineProps<{ count: number; busy: boolean }>();

const emit = defineEmits<{ more: [] }>();

const { t } = useI18n();
</script>
