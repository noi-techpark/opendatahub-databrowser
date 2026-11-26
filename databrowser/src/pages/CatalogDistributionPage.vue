<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <CatalogRouteGate>
    <ViewerListPage />
  </CatalogRouteGate>
</template>

<script setup lang="ts">
import CatalogRouteGate from '../domain/catalog/ui/CatalogRouteGate.vue';
import ViewerListPage from '../domain/viewers/shell/ViewerListPage.vue';
</script>
