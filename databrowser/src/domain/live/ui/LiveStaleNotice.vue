<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Above a live page's last good read while the next reads fail -->
<template>
  <p
    v-if="live.status.value.state === 'error'"
    role="alert"
    class="bg-hint-error-secondary px-4 py-2 text-sm"
    data-test="live-stale"
  >
    {{ t('live.state.stale', { at }) }}
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/components/utils/dateTime';
import type { LiveDocument } from '../useLiveDocument';

const props = defineProps<{
  live: Pick<LiveDocument<unknown>, 'status' | 'updatedAt'>;
}>();

const { t } = useI18n();

const at = computed(() => {
  const updatedAt = props.live.updatedAt.value;
  return updatedAt == null ? '–' : formatDateTime(updatedAt, { seconds: true });
});
</script>
