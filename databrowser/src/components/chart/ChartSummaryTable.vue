<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <table class="sr-only" data-test="chart-summary">
    <caption>
      {{
        caption
      }}
    </caption>
    <thead>
      <tr>
        <th scope="col">{{ t('components.chart.table.series') }}</th>
        <th scope="col">{{ t('components.chart.table.count') }}</th>
        <th scope="col">{{ t('components.chart.table.range') }}</th>
        <th scope="col">{{ t('components.chart.table.latest') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.key">
        <th scope="row">{{ row.label }}</th>
        <td>{{ row.count }}</td>
        <td>{{ row.range }}</td>
        <td>{{ row.latest }}</td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { SummaryRow } from './entries';

defineProps<{
  caption: string;
  rows: SummaryRow[];
}>();

const { t } = useI18n();
</script>
