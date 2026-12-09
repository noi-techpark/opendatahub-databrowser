<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The tour's ring and popover, once for the whole app, so a tour follows
the person from page to page -->
<template>
  <TourLayer v-if="runner" :runner="runner" :labels="labels" />
</template>

<script setup lang="ts">
import { TourLayer } from 'opendatahub-vue-design';
import { computed } from 'vue';
import { useTourRunner } from '../databrowserTour';
import { messagesFor } from '../messages';

const runner = useTourRunner();

const labels = computed(
  () => messagesFor(runner?.language.value ?? 'en').chrome
);
</script>
