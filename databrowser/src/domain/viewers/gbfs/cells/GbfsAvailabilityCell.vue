<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Bikes and free docks of a station as one bar, the size of the sparkline
cell: what can be taken and what can be returned, side by side -->
<template>
  <span v-if="bikes == null && docks == null" class="text-gray-600">{{
    t('viewers.gbfs.availability.none')
  }}</span>
  <span v-else class="flex w-full flex-col gap-1">
    <span
      class="flex h-2 w-full overflow-hidden rounded-sm bg-gray-250"
      role="img"
      :aria-label="
        t('viewers.gbfs.availability.label', {
          bikes: bikes ?? 0,
          docks: docks ?? 0,
        })
      "
    >
      <span class="bg-green-500" :style="{ width: `${share(bikes)}%` }" />
      <span class="bg-gray-600" :style="{ width: `${share(disabled)}%` }" />
    </span>
    <span class="text-xs tabular-nums">
      {{
        [
          t('viewers.gbfs.availability.bikes', { count: bikes ?? '–' }),
          disabled
            ? t('viewers.gbfs.availability.disabled', { count: disabled })
            : undefined,
          t('viewers.gbfs.availability.docks', { count: docks ?? '–' }),
        ]
          .filter(Boolean)
          .join(' · ')
      }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = withDefaults(
  defineProps<{ bikes?: number; docks?: number; disabled?: number }>(),
  { bikes: undefined, docks: undefined, disabled: undefined }
);

const { t } = useI18n();

const total = computed(
  () => (props.bikes ?? 0) + (props.disabled ?? 0) + (props.docks ?? 0)
);

const share = (n?: number) =>
  total.value === 0 || n == null ? 0 : (n / total.value) * 100;
</script>
