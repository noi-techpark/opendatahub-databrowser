<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <SingleDatasetLayout>
    <component :is="body" v-if="body != null" />
  </SingleDatasetLayout>
</template>

<script setup lang="ts">
import SingleDatasetLayout from '../../../pages/datasets/SingleDatasetLayout.vue';
import { useViewerBody } from './useViewerBody';

const body = useViewerBody('record');
</script>
