<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <nav
    :aria-label="t('home.viewSwitch.label')"
    class="flex items-center gap-1"
    data-test="view-switch"
  >
    <ButtonLink
      v-for="view in views"
      :key="view"
      :to="store.last[view]"
      :variant="view === current ? Variant.soft : Variant.ghost"
      :size="Size.xs"
      class="px-3 py-1.5 font-semibold"
      :aria-current="view === current ? 'page' : undefined"
      :data-test="`view-switch-${view}`"
      :data-tour="`view-switch-${view}`"
    >
      {{ t(`home.viewSwitch.${view}`) }}
    </ButtonLink>
  </nav>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import ButtonLink from '@/components/button/ButtonLink.vue';
import { Size, Variant } from '@/components/button/types';
import { useViewSwitchStore, type SwitchView } from '../viewSwitchStore';

const views: SwitchView[] = ['map', 'charts', 'table'];

const { t } = useI18n();

const props = defineProps<{ current: SwitchView }>();

const route = useRoute();
const store = useViewSwitchStore();

// The route changes before this page unmounts; the address of the page
// being left for must not be remembered as this side's
const page = route.name;

watch(
  () => route.fullPath,
  (fullPath) => {
    if (route.name === page) store.remember(props.current, fullPath);
  },
  { immediate: true }
);
</script>
