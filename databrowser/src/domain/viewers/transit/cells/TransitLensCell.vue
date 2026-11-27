<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A lens as a cell of the registry, so a generated detail configuration
places it in a category of its own -->
<template>
  <div v-if="distribution && type && id" class="text-black">
    <component
      :is="lensComponents[lens]"
      :distribution="distribution"
      :type="type"
      :id="id"
    />
  </div>
</template>

<script setup lang="ts">
import { lensComponents } from '../lenses/lensComponents';

defineProps<{
  lens: string;
  distribution?: string;
  type?: string;
  id?: string;
}>();
</script>
