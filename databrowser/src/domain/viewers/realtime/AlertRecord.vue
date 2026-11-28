<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One alert of the feed through the content detail: its facts, every
translation and the ids it affects, one category each -->
<template>
  <GeneratedDetail
    :view="detail.view"
    :data="detail.data"
    data-test="alert-detail"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import GeneratedDetail from '../../datasets/ui/common/GeneratedDetail.vue';
import { alertDetail } from './alertDetail';
import type { RealtimeFormat } from './format';
import type { Alert } from './model';
import { useRealtimeText } from './realtimeText';

const props = defineProps<{
  alert: Alert;
  terms: RealtimeFormat['terms'];
  // The feed's time of the read, which says whether the alert is in force
  at: number;
}>();

const { t } = useI18n();
const text = useRealtimeText();

const detail = computed(() =>
  alertDetail({
    t,
    term: (key) => t(`viewers.realtime.terms.${props.terms}.${key}`),
    text,
    alert: props.alert,
    at: props.at,
  })
);
</script>
