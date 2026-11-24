<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <svg
    :width="spec.width"
    :height="spec.height"
    :viewBox="spec.viewBox"
    :fill="spec.fill ?? 'none'"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    v-html="spec.body"
  ></svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { icons, type IconName } from '../lib/icons';

const props = defineProps<{ name: IconName }>();

const spec = computed(() => icons[props.name]);
</script>
