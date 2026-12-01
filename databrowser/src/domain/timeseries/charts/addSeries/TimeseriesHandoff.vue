<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- When a station search also names data types: a way over to them, with the
number of data types it names. It reads the data type list, loaded once -->
<template>
  <div v-if="count > 0" class="flex flex-col gap-1" data-test="handoff">
    <h4 class="text-xs font-semibold tracking-wide text-gray-700 uppercase">
      {{ t('timeseries.charts.add.handoff.label') }}
    </h4>
    <p class="text-sm text-gray-700">
      {{ t('timeseries.charts.add.handoff.hint', { q: text }) }}
    </p>
    <OptionButton
      class="self-start"
      data-test="handoff-button"
      @click="emit('go')"
    >
      {{ t('timeseries.charts.add.handoff.button', { q: text, count }) }}
    </OptionButton>
  </div>
</template>

<script setup lang="ts">
import OptionButton from './OptionButton.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { findDataTypes } from './dataTypes';
import { useDataTypeEntries } from './useAddSeriesQueries';

const props = defineProps<{ text: string }>();

const emit = defineEmits<{ go: [] }>();

const { t } = useI18n();

const { entries } = useDataTypeEntries();

const count = computed(
  () => findDataTypes(entries.value, props.text, undefined).length
);
</script>
