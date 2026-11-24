<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="relative flex items-center">
    <SelectCustom
      id="mobile-view-picker"
      extra-button-classes="h-11"
      :options="options"
      v-model="internalPicked"
      :size="SelectSize.xs"
      :show-search-when-at-least-count-options="Infinity"
      :z-index="10"
      :label="t('catalog.view.label')"
      :iconComponent="OdhView"
      extra-height
    />
  </div>
</template>

<script setup lang="ts">
import { ref, toRefs, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { SelectOption, SelectSize } from '../select/types';
import OdhView from '@/components/svg/odh/OdhView.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';

const { t } = useI18n();

const props = defineProps<{ picked: string; options: SelectOption[] }>();

const { picked } = toRefs(props);

const emit = defineEmits<{
  (event: 'pickedChange', choice: string): void;
}>();

const internalPicked = ref(picked.value);

watch(picked, () => (internalPicked.value = picked.value));

watch(internalPicked, (v) => {
  if (v !== picked.value) {
    emit('pickedChange', v);
  }
});
</script>
