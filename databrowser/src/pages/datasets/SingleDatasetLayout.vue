<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <DatasetBaseLayout>
    <RecordNavigation />
    <section
      :class="ignoreSectionStyling ? '' : `scroll-panel flex flex-col`"
    >
      <slot></slot>
    </section>
  </DatasetBaseLayout>
</template>

<script setup lang="ts">
import RecordNavigation from '../../domain/datasets/ui/header/RecordNavigation.vue';
import DatasetBaseLayout from './DatasetBaseLayout.vue';

withDefaults(
  defineProps<{
    ignoreSectionStyling?: boolean;
  }>(),
  {
    ignoreSectionStyling: false,
  }
);
</script>
