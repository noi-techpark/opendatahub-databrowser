<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <RealtimeBody :format-of="siriFormat" />
</template>

<script setup lang="ts">
import { siriFormat } from './siri';
import RealtimeBody from './RealtimeBody.vue';
</script>
