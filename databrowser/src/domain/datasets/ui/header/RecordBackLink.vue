<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The way from a record back to its list, first in a record's sub-bar -->
<template>
  <ButtonLink
    variant="ghost"
    size="xs"
    class="mr-2 flex h-6 items-center bg-white px-3 py-1 md:mr-9"
    :to="to"
    data-test="table-view-link"
    data-tour="record-back"
  >
    <IconStrokedArrowDown class="mr-1 -ml-1 size-5 rotate-90 stroke-current" />
    <span class="line-height-1">{{ label }}</span>
  </ButtonLink>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import ButtonLink from '@/components/button/ButtonLink.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';

withDefaults(defineProps<{ to?: RouteLocationRaw; label: string }>(), {
  to: undefined,
});
</script>
