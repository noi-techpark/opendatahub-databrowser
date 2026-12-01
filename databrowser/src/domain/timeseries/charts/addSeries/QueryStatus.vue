<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The loading line or the error of a request of the panel -->
<template>
  <p
    v-if="error != null"
    role="alert"
    class="m-4 bg-hint-error-secondary px-3 py-2 text-sm text-hint-error"
    data-test="query-error"
  >
    {{ t(`timeseries.errors.${errorReason(error)}`) }}
  </p>
  <p
    v-else-if="pending"
    class="px-4 py-3 text-sm text-gray-700"
    data-test="query-loading"
  >
    {{ t('timeseries.charts.add.loading') }}
  </p>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { errorReason } from '../../timeseriesErrors';

withDefaults(defineProps<{ pending: boolean; error?: unknown }>(), {
  error: undefined,
});

const { t } = useI18n();
</script>
