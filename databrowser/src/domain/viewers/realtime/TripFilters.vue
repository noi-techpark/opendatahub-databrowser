<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of the trips: line, least delay and order -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="realtime-filters"
    @submit.prevent
  >
    <RealtimeLineField :url="url" :term="routeTerm" :routes="routes" />
    <ToolBoxField
      v-slot="{ id, hintId }"
      :label="t('viewers.realtime.filters.delay')"
      :hint="t('viewers.realtime.filters.delayHint')"
    >
      <InputCustom
        :id="id"
        :described-by="hintId"
        v-model="delay"
        type="number"
        :min="1"
        inputmode="numeric"
        input-classes="text-sm"
        :placeholder="t('viewers.realtime.filters.anyDelay')"
        data-test="filter-delay"
        @change="applyDelay"
      />
    </ToolBoxField>
    <RealtimeSortField
      :url="url"
      :sorts="['feed', 'delay', 'route']"
      :route-term="routeTerm"
    />
  </form>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import InputCustom from '@/components/input/InputCustom.vue';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import RealtimeLineField from './RealtimeLineField.vue';
import RealtimeSortField from './RealtimeSortField.vue';
import type { RealtimeUrl } from './urlState';

const props = defineProps<{
  url: RealtimeUrl;
  routeTerm: string;
  routes: string[];
}>();

const { t } = useI18n();

// The typed value applies once committed, not at every keystroke
const delay = ref<string | number>('');
watch(
  () => props.url.state.value.delay,
  (minutes) => (delay.value = minutes ?? ''),
  { immediate: true }
);

const applyDelay = () => {
  const minutes = Number(delay.value);
  props.url.set({
    delay: Number.isInteger(minutes) && minutes > 0 ? minutes : undefined,
  });
};
</script>
