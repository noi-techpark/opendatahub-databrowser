<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Every state of a live read but a loaded one, said plainly: nothing is
left blank and nothing fails silently. A failure is one alert with the
address it read and its actions -->
<template>
  <ContentAlignmentX class="flex flex-col gap-3 py-6" data-test="live-state">
    <template v-if="status.state === 'empty'">
      <h3 class="font-semibold" data-test="live-empty">
        {{ t('live.state.empty', { noun }) }}
      </h3>
      <p class="max-w-2xl text-sm text-gray-700">
        {{
          t('live.state.emptyHint', {
            at: formatDateTime(status.updatedAt, { seconds: true }),
            format,
            seconds: interval / 1000,
          })
        }}
      </p>
    </template>

    <div
      v-else-if="status.state === 'error'"
      role="alert"
      class="flex flex-col gap-3"
      data-test="live-failure"
    >
      <AlertError
        :title="
          t('live.state.error', {
            reason: t(`live.error.${status.error.reason}`, {
              status: status.error.status ?? '',
            }),
          })
        "
      >
        {{ t('live.state.errorHint') }}
      </AlertError>
      <div class="flex flex-wrap items-center gap-2">
        <code
          class="block max-w-full rounded-sm bg-gray-50 p-2 font-mono text-xs break-all"
          >GET {{ url }}</code
        >
        <ButtonCustom
          :size="Size.xs"
          class="px-3 py-1.5"
          data-test="live-copy-url"
          @click="copy(url)"
        >
          {{ copied ? t('live.feed.copied') : t('live.feed.copyUrl') }}
        </ButtonCustom>
        <ButtonExternalLink
          :href="url"
          variant="ghost"
          size="xs"
          class="px-3 py-1.5"
        >
          {{ t('live.feed.open') }}
        </ButtonExternalLink>
      </div>
    </div>

    <p v-else class="animate-pulse text-sm text-gray-700">
      {{ t('live.bar.reading') }}
    </p>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { useClipboard } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import AlertError from '@/components/alert/AlertError.vue';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import ButtonExternalLink from '@/components/button/ButtonExternalLink.vue';
import { Size } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import { formatDateTime } from '@/components/utils/dateTime';
import type { LiveStatus } from '../livePoller';

defineProps<{
  status: LiveStatus;
  url: string;
  // What the view lists, in the plural: "vehicles"
  noun: string;
  // The encoding read, such as "GTFS-RT JSON"
  format: string;
  interval: number;
}>();

const { t } = useI18n();

const { copy, copied } = useClipboard();
</script>
