<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Reads the next page; the API counts nothing, so it promises a page, not a
total. While it reads, the button stays focusable and ignores clicks; when the
read fails, it says so and asks again from where it stopped -->
<template>
  <div class="mx-4 my-2.5 flex flex-col gap-1.5">
    <p
      v-if="error != null"
      role="alert"
      class="bg-hint-error-secondary px-3 py-2 text-sm text-hint-error"
      data-test="load-more-error"
    >
      {{ t(`timeseries.errors.${errorReason(error)}`) }}
    </p>
    <button
      ref="button"
      type="button"
      class="h-9 w-full rounded-sm border border-dashed border-gray-600 bg-white text-sm font-semibold text-green-500 hover:bg-gray-50 aria-disabled:cursor-default aria-disabled:opacity-50"
      :aria-disabled="busy || undefined"
      data-test="load-more"
      @click="more"
    >
      {{ label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorReason } from '../../timeseriesErrors';
import { usePanelFocus } from './panelFocus';

const props = withDefaults(
  defineProps<{ count: number; busy: boolean; error?: unknown }>(),
  { error: undefined }
);

const emit = defineEmits<{ more: [] }>();

const { t } = useI18n();
const focusPanel = usePanelFocus();
const button = useTemplateRef<HTMLButtonElement>('button');

const label = computed(() => {
  if (props.busy) return t('timeseries.charts.add.loading');
  return props.error == null
    ? t('timeseries.charts.add.showMore', { count: props.count })
    : t('timeseries.charts.add.retry');
});

const more = () => {
  if (!props.busy) emit('more');
};

// The last page read takes the button away
onBeforeUnmount(() => {
  if (button.value != null && document.activeElement === button.value) {
    focusPanel();
  }
});
</script>
