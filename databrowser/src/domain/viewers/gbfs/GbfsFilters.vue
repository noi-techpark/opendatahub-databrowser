<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of a GBFS system: plain fields, each written to the
address as it changes -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="gbfs-filters"
    @submit.prevent
  >
    <ToolBoxField v-slot="{ id }" :label="t('viewers.gbfs.filters.region')">
      <SelectCustom
        :id="id"
        :model-value="url.state.value.region ?? ''"
        :options="regionOptions"
        :size="SelectSize.sm"
        data-test="gbfs-filter-region"
        @update:model-value="url.set({ region: String($event) })"
      />
    </ToolBoxField>
    <CheckboxCustom
      :model-value="url.state.value.renting"
      :label="t('viewers.gbfs.filters.renting')"
      data-test="gbfs-filter-renting"
      @update:model-value="url.set({ renting: $event })"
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
import type { Gbfs } from './gbfs';
import type { GbfsUrl } from './urlState';

const props = defineProps<{ url: GbfsUrl; regions: Gbfs['regions'] }>();

const { t } = useI18n();

const regionOptions = computed(() => [
  { label: t('viewers.gbfs.filters.all'), value: '' },
  ...props.regions.map((region) => ({
    label: region.name ?? region.id,
    value: region.id,
  })),
]);
</script>
