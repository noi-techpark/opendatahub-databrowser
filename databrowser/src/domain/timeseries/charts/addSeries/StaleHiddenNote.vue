<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Under Fresh only: how many loaded series it hides, and a way to show them -->
<template>
  <p
    v-if="count > 0"
    class="flex flex-wrap items-center gap-2 px-4 py-2 text-sm text-gray-700"
    data-test="stale-hidden"
  >
    {{ t('timeseries.charts.add.staleHidden', count) }}
    <button
      type="button"
      class="text-green-500 underline"
      @click="emit('show')"
    >
      {{ t('timeseries.charts.add.showStale') }}
    </button>
  </p>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

defineProps<{ count: number }>();

const emit = defineEmits<{ show: [] }>();

const { t } = useI18n();
</script>
