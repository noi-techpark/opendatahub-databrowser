<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <ToolBoxField v-slot="{ id }" :label="t('viewers.realtime.filters.order')">
    <SelectCustom
      :id="id"
      :model-value="url.state.value.sort"
      :options="options"
      :size="SelectSize.sm"
      data-test="filter-sort"
      @update:model-value="setSort(String($event))"
    />
  </ToolBoxField>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize } from '@/components/select/types';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import { realtimeSchema, type RealtimeUrl } from './urlState';

type Sort = RealtimeUrl['state']['value']['sort'];

const props = defineProps<{
  url: RealtimeUrl;
  // The orders the entity's rows can take, in the order offered
  sorts: readonly Sort[];
  routeTerm: string;
}>();

const { t } = useI18n();

const options = computed(() =>
  props.sorts.map((sort) => ({
    label:
      sort === 'route'
        ? t('viewers.realtime.filters.sorts.route', { route: props.routeTerm })
        : t(`viewers.realtime.filters.sorts.${sort}`),
    value: sort,
  }))
);

const setSort = (value: string) =>
  props.url.set({ sort: realtimeSchema.fields.sort.parse([value]) });
</script>
