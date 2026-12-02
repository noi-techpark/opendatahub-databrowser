<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <a
    :href="href"
    :class="classes"
    class="flex items-center gap-2 no-underline"
    :target="newTab ? '_blank' : undefined"
    :rel="newTab ? 'noopener' : undefined"
  >
    <slot></slot>
  </a>
</template>

<script setup lang="ts">
import { classes } from './styles';

withDefaults(
  defineProps<{
    href: string;
    // Another Open Data Hub app opens in place, as its own header does
    newTab?: boolean;
  }>(),
  { newTab: true }
);
</script>
