<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Whether an alert is in force now, over the periods it names -->
<template>
  <span class="flex flex-col items-start gap-1">
    <TagCustom
      :text="
        active
          ? t('viewers.realtime.period.active')
          : t('viewers.realtime.period.inactive')
      "
      :type="active ? 'green' : 'white'"
      size="xs"
      has-dot
    />
    <span class="text-xs text-gray-700">{{ text }}</span>
  </span>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';

withDefaults(defineProps<{ active?: boolean; text?: string }>(), {
  active: false,
  text: '',
});

const { t } = useI18n();
</script>
