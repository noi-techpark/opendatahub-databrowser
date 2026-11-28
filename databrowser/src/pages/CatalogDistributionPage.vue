<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <CatalogRouteGate>
    <DatasetBaseLayout>
      <ViewerBody page="list" />
    </DatasetBaseLayout>
  </CatalogRouteGate>
</template>

<script setup lang="ts">
import CatalogRouteGate from '../domain/catalog/ui/CatalogRouteGate.vue';
import ViewerBody from '../domain/viewers/shell/ViewerBody.vue';
import DatasetBaseLayout from './datasets/DatasetBaseLayout.vue';
</script>
