<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A record id the graph's version does not hold: an unknown type or key,
or an entity of a known type that is not there -->
<template>
  <ContentAlignmentX
    class="flex flex-col gap-2 py-6"
    data-test="transit-record-missing"
    data-tour="transit-record-missing"
  >
    <h2 class="font-semibold">
      {{
        type == null
          ? t('viewers.transit.record.unknown', { id: recordId, version })
          : t('viewers.transit.record.missing', {
              type: type.title,
              id: entityId,
              version,
            })
      }}
    </h2>
    <p class="max-w-2xl text-sm text-gray-700">
      {{ t('viewers.transit.record.missingHint') }}
    </p>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import type { TypeDescriptor } from './api/types';

withDefaults(
  defineProps<{
    type?: TypeDescriptor;
    recordId: string;
    entityId: string;
    version: string;
  }>(),
  { type: undefined }
);

const { t } = useI18n();
</script>
