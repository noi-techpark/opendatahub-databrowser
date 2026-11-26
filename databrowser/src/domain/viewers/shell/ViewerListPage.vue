<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <DatasetBaseLayout>
    <component :is="body" v-if="body != null" />
  </DatasetBaseLayout>
</template>

<script setup lang="ts">
import DatasetBaseLayout from '../../../pages/datasets/DatasetBaseLayout.vue';
import { useViewerBody } from './useViewerBody';

const body = useViewerBody('list');
</script>
