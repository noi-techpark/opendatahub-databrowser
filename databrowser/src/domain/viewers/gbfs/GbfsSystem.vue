<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- What the system says about itself through the content detail: one
category each for its information, vehicle types, pricing, hours and regions;
a part the system does not publish says so -->
<template>
  <GeneratedDetail
    :view="detail.view"
    :data="detail.data"
    data-test="gbfs-system"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import GeneratedDetail from '../../datasets/ui/common/GeneratedDetail.vue';
import type { Gbfs } from './gbfs';
import { systemDetail } from './systemDetail';

const props = defineProps<{ gbfs: Gbfs }>();

const { t } = useI18n();

const detail = computed(() => systemDetail(t, props.gbfs));
</script>
