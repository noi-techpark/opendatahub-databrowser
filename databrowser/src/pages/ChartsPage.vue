<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <ChartsPage>
    <template #switch>
      <ViewSwitch current="charts" />
    </template>
  </ChartsPage>
</template>

<script setup lang="ts">
import ViewSwitch from '@/domain/home/ui/ViewSwitch.vue';
import ChartsPage from '@/domain/timeseries/charts/ChartsPage.vue';
</script>
