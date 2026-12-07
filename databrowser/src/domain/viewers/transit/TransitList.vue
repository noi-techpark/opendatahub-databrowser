<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The page of a GTFS or NeTEx archive. The header binds search and
filters only once there is a graph to search -->
<template>
  <QuerifyState
    v-if="graph.data.value == null"
    :error="graph.error.value"
    :loading="graph.isPending.value"
    @retry="graph.refetch()"
  />
  <TransitListBody v-else :version="graph.data.value" />
</template>

<script setup lang="ts">
import QuerifyState from './QuerifyState.vue';
import TransitListBody from './TransitListBody.vue';
import { useCatalogDatasetId, useGraphVersion } from './useTransitContext';

const { graph } = useGraphVersion(useCatalogDatasetId());
</script>
