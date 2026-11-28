<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <ToolBoxField v-slot="{ id }" :label="term">
    <SelectCustom
      :id="id"
      :model-value="url.state.value.line[0] ?? ''"
      :options="options"
      :size="SelectSize.sm"
      data-test="filter-line"
      @update:model-value="setLine(String($event))"
    />
  </ToolBoxField>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize } from '@/components/select/types';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import type { RealtimeUrl } from './urlState';

const props = defineProps<{
  url: RealtimeUrl;
  term: string;
  routes: string[];
}>();

const { t } = useI18n();

const options = computed(() => [
  {
    label: t('viewers.realtime.filters.all', { count: props.routes.length }),
    value: '',
  },
  ...props.routes.map((route) => ({ label: route, value: route })),
]);

const setLine = (value: string) =>
  props.url.set({ line: value === '' ? [] : [value] });
</script>
