<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- What a station reports of itself; a state it does not report is left out -->
<template>
  <span class="flex flex-wrap gap-1">
    <TagCustom
      v-if="installed != null"
      :text="
        t(`viewers.gbfs.state.${installed ? 'installed' : 'notInstalled'}`)
      "
      :type="installed ? 'green' : 'white'"
      size="xs"
      has-dot
    />
    <TagCustom
      v-if="renting != null"
      :text="t(`viewers.gbfs.state.${renting ? 'renting' : 'notRenting'}`)"
      :type="renting ? 'green' : 'white'"
      size="xs"
    />
    <TagCustom
      v-if="returning != null"
      :text="
        t(`viewers.gbfs.state.${returning ? 'returning' : 'notReturning'}`)
      "
      :type="returning ? 'green' : 'white'"
      size="xs"
    />
    <TagCustom
      v-if="virtual"
      :text="t('viewers.gbfs.state.virtual')"
      type="blue"
      size="xs"
    />
  </span>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';

withDefaults(
  defineProps<{
    installed?: boolean;
    renting?: boolean;
    returning?: boolean;
    virtual?: boolean;
  }>(),
  {
    installed: undefined,
    renting: undefined,
    returning: undefined,
    virtual: false,
  }
);

const { t } = useI18n();
</script>
