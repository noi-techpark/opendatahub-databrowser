<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <SeriesValue :value="value" :kind="kind" />
</template>

<script setup lang="ts">
import SeriesValue from '../../../timeseries/ui/SeriesValue.vue';
import { ValueKind } from '../../../timeseries/valueKinds';

withDefaults(defineProps<{ value?: unknown; kind?: ValueKind }>(), {
  value: undefined,
  kind: undefined,
});
</script>
