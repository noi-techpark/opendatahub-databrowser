<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <RealtimeRecordBody :format-of="gtfsRtFormat" />
</template>

<script setup lang="ts">
import { gtfsRtFormat } from './gtfsRt';
import RealtimeRecordBody from './RealtimeRecordBody.vue';
</script>
