<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <label class="flex flex-col gap-1">
    <span class="font-semibold">{{ t('viewers.realtime.filters.order') }}</span>
    <select
      class="rounded-sm border-gray-400 text-sm"
      :value="url.state.value.sort"
      data-test="filter-sort"
      @change="setSort(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="sort in sorts" :key="sort" :value="sort">
        {{
          sort === 'route'
            ? t('viewers.realtime.filters.sorts.route', { route: routeTerm })
            : t(`viewers.realtime.filters.sorts.${sort}`)
        }}
      </option>
    </select>
  </label>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { realtimeSchema, type RealtimeUrl } from './urlState';

type Sort = RealtimeUrl['state']['value']['sort'];

const props = defineProps<{
  url: RealtimeUrl;
  // The orders the entity's rows can take, in the order offered
  sorts: readonly Sort[];
  routeTerm: string;
}>();

const { t } = useI18n();

const setSort = (value: string) =>
  props.url.set({ sort: realtimeSchema.fields.sort.parse([value]) });
</script>
