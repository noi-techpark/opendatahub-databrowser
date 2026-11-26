<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <template v-if="!ownNavigation">
    <ContentDivider />
    <DatasetNavigation />
    <ContentDivider />
  </template>
</template>

<script setup lang="ts">
import ContentDivider from '@/components/content/ContentDivider.vue';
import { useOwnRecordNavigation } from '@/domain/viewers/shell/recordNavigation';
import DatasetNavigation from './DatasetNavigation.vue';

const ownNavigation = useOwnRecordNavigation();
</script>
