<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The JSON tab of a series page: the history request and its response -->
<template>
  <ContentAlignmentX class="flex flex-col gap-3 pb-4" data-test="series-json">
    <h3 class="font-semibold">{{ t('viewers.timeseries.page.request') }}</h3>
    <code
      class="block rounded-sm bg-gray-50 p-3 font-mono text-sm break-all"
      data-test="series-request"
      >GET {{ requestUrl }}</code
    >
    <div class="flex gap-2">
      <ButtonCustom
        :size="Size.xs"
        class="px-3 py-1.5"
        :disabled="requestUrl == null"
        @click="requestUrl && copy(requestUrl)"
      >
        {{
          copied
            ? t('viewers.timeseries.page.copied')
            : t('viewers.timeseries.page.copy')
        }}
      </ButtonCustom>
      <ButtonExternalLink
        v-if="requestUrl != null"
        :href="requestUrl"
        variant="ghost"
        size="xs"
        class="px-3 py-1.5"
      >
        {{ t('viewers.timeseries.page.open') }}
      </ButtonExternalLink>
    </div>
    <h3 class="font-semibold">
      {{ t('viewers.timeseries.page.response') }}
      <span v-if="page.data.value" class="font-normal text-gray-700">
        ·
        {{
          t('viewers.timeseries.page.rows', {
            count: page.data.value.data.length,
          })
        }}
      </span>
    </h3>
    <p
      v-if="page.error.value != null"
      role="alert"
      class="text-sm text-hint-error"
    >
      {{ t(`timeseries.errors.${errorReason(page.error.value)}`) }}
    </p>
    <p
      v-else-if="page.isPending.value"
      role="status"
      class="text-sm text-gray-700"
    >
      {{ t('components.chart.loading') }}
    </p>
    <pre
      v-else
      class="max-h-[60vh] overflow-auto rounded-sm border border-gray-300 bg-white p-3 font-mono text-xs"
      data-test="series-response"
      >{{ response }}</pre>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { useClipboard } from '@vueuse/core';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import ButtonExternalLink from '@/components/button/ButtonExternalLink.vue';
import { Size } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import type { useHistoryPage } from '../../../timeseries/useTimeseries';

const props = defineProps<{
  requestUrl?: string;
  page: ReturnType<typeof useHistoryPage>;
}>();

const { t } = useI18n();
const { copy, copied } = useClipboard();

const response = computed(() =>
  props.page.data.value == null
    ? ''
    : JSON.stringify(props.page.data.value, null, 2)
);
</script>
