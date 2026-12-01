<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Before a search: what to type, and the station types to start from -->
<template>
  <div class="flex flex-col gap-2 px-4 py-5" data-test="start-state">
    <h3 class="text-lg font-semibold">
      {{ t('timeseries.charts.add.start.title') }}
    </h3>
    <p class="text-sm text-gray-700">
      {{ t('timeseries.charts.add.start.hint') }}
    </p>
    <h4
      class="mt-2 text-xs font-semibold tracking-wide text-gray-700 uppercase"
    >
      {{ t('timeseries.charts.add.start.stationTypes') }}
    </h4>
    <ul class="flex flex-wrap gap-1.5">
      <li v-for="stype in stationTypes" :key="stype">
        <OptionButton data-test="start-stype" @click="emit('stype', stype)">
          {{ stype }}
        </OptionButton>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import OptionButton from './OptionButton.vue';
import { useI18n } from 'vue-i18n';

defineProps<{ stationTypes: readonly string[] }>();

const emit = defineEmits<{ stype: [stype: string] }>();

const { t } = useI18n();
</script>
