<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of the alerts: line, active now, the language of
their texts and order -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="realtime-filters"
    @submit.prevent
  >
    <RealtimeLineField :url="url" :term="routeTerm" :routes="routes" />
    <CheckboxCustom
      :model-value="url.state.value.active"
      :label="t('viewers.realtime.filters.active')"
      data-test="filter-active"
      @update:model-value="url.set({ active: $event })"
    />
    <ToolBoxField
      v-if="languages.length > 0"
      v-slot="{ id, hintId }"
      :label="t('viewers.realtime.filters.language')"
      :hint="t('viewers.realtime.filters.languageHint')"
    >
      <SelectCustom
        :id="id"
        :described-by="hintId"
        :model-value="language"
        :options="languageOptions"
        :size="SelectSize.sm"
        data-test="filter-lang"
        @update:model-value="url.set({ lang: String($event) })"
      />
    </ToolBoxField>
    <RealtimeSortField
      :url="url"
      :sorts="['feed', 'route']"
      :route-term="routeTerm"
    />
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize } from '@/components/select/types';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import RealtimeLineField from './RealtimeLineField.vue';
import RealtimeSortField from './RealtimeSortField.vue';
import type { RealtimeUrl } from './urlState';

const props = defineProps<{
  url: RealtimeUrl;
  routeTerm: string;
  routes: string[];
  // The languages of the feed's texts and the one shown
  languages: string[];
  language: string;
}>();

const { t } = useI18n();

const languageOptions = computed(() =>
  props.languages.map((value) => ({
    label: value || t('viewers.realtime.filters.noLanguage'),
    value,
  }))
);
</script>
