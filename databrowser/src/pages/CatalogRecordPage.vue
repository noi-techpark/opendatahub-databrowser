<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <CatalogRouteGate>
    <DatasetDetailPage />
  </CatalogRouteGate>
</template>

<script setup lang="ts">
import CatalogRouteGate from '../domain/catalog/ui/CatalogRouteGate.vue';
import DatasetDetailPage from './datasets/DatasetDetailPage.vue';
</script>
