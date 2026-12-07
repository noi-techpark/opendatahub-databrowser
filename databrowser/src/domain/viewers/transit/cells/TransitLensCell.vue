<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A lens as a cell of the registry, so a generated detail configuration
places it in a category of its own -->
<template>
  <div v-if="catalogDataset && type && id" class="text-black">
    <component
      :is="lensComponents[lens]"
      :catalog-dataset="catalogDataset"
      :type="type"
      :id="id"
    />
  </div>
</template>

<script setup lang="ts">
import { lensComponents } from '../lenses/lensComponents';

defineProps<{
  lens: string;
  catalogDataset?: string;
  type?: string;
  id?: string;
}>();
</script>
