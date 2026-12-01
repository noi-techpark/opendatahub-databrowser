<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The loading line or the error of a request of the panel, with a way to
ask again. The loading line is not a live region: the panel's results
region reads it out -->
<template>
  <div
    v-if="error != null"
    role="alert"
    class="m-4 flex flex-wrap items-center gap-3 bg-hint-error-secondary px-3 py-2 text-sm text-hint-error"
    data-test="query-error"
  >
    <span>{{ t(`timeseries.errors.${errorReason(error)}`) }}</span>
    <button
      ref="retry"
      type="button"
      class="ml-auto font-semibold underline"
      data-test="query-retry"
      @click="emit('retry')"
    >
      {{ t('timeseries.charts.add.retry') }}
    </button>
  </div>
  <p
    v-else-if="pending"
    class="px-4 py-3 text-sm text-gray-700"
    data-test="query-loading"
  >
    {{ t('timeseries.charts.add.loading') }}
  </p>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorReason } from '../../timeseriesErrors';
import { useFocusHandoff } from './panelFocus';

withDefaults(defineProps<{ pending: boolean; error?: unknown }>(), {
  error: undefined,
});

const emit = defineEmits<{ retry: [] }>();

const { t } = useI18n();

// A retry replaces the error, and its button, with the loading line
useFocusHandoff(useTemplateRef<HTMLElement>('retry'));
</script>
