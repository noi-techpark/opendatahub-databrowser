<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A read of the service that failed: a busy or unreachable service
says so and offers a retry, anything else shows the service's own words.
The retry is part of the alert, so it is announced and found with it -->
<template>
  <div
    role="alert"
    class="flex flex-col gap-2"
    data-test="transit-failure"
    data-tour="transit-failure"
  >
    <AlertError
      :title="
        failure === 'unavailable'
          ? t('viewers.transit.state.unavailable')
          : t('viewers.transit.state.failed')
      "
      :data-test="`transit-${failure}`"
    >
      {{
        failure === 'unavailable'
          ? t('viewers.transit.state.unavailableHint')
          : message
      }}
    </AlertError>
    <ButtonCustom
      :size="Size.xs"
      class="self-start px-3 py-1.5"
      data-test="transit-retry"
      @click="emit('retry')"
    >
      {{ t('viewers.transit.state.retry') }}
    </ButtonCustom>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import AlertError from '@/components/alert/AlertError.vue';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size } from '@/components/button/types';
import type { QuerifyFailure } from './api/querifyApi';

defineProps<{ failure: QuerifyFailure; message?: string }>();

const emit = defineEmits<{ retry: [] }>();

const { t } = useI18n();
</script>
