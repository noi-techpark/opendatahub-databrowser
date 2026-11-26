<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex flex-col items-start gap-1">
    <span>{{ name ?? code }}</span>
    <span class="text-xs text-gray-700">{{ type }} · {{ code }}</span>
    <TagCustom
      v-if="active != null"
      :text="
        active
          ? t('viewers.timeseries.series.active')
          : t('viewers.timeseries.series.inactive')
      "
      :type="active ? 'green' : 'white'"
      size="xs"
      has-dot
    />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';

withDefaults(
  defineProps<{
    code: string;
    type: string;
    name?: string;
    active?: boolean;
  }>(),
  { name: undefined, active: undefined }
);

const { t } = useI18n();
</script>
