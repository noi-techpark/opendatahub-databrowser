<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <router-view></router-view>
  <TourHost v-if="TourHost" />
</template>

<script lang="ts" setup>
import { provideLinkComponent } from 'opendatahub-vue-design';
import { defineAsyncComponent, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { useCanonicalHead } from './domain/contentpage/head/canonicalHead';
import { runViewMigration } from './domain/user/viewMigration';

// The design system's links to a path of this app, as the header's, route
// without a page load
provideLinkComponent(RouterLink);

// The tour's layer and texts load only in a build with tours
const TourHost =
  import.meta.env.VITE_APP_TOUR === 'true'
    ? defineAsyncComponent(() => import('./domain/tour/ui/TourHost.vue'))
    : undefined;

// Head injection: set canonical URL
useCanonicalHead();

// Saved column sets move from MetaData ids and API paths to catalog datasets
onMounted(runViewMigration);
</script>

<style>
@font-face {
  font-family: 'SourceSansPro';
  font-weight: 400;
  font-style: normal;
  font-display: auto;
  src: url('/fonts/SourceSansPro-Regular.ttf') format('truetype');
}

@font-face {
  font-family: 'SourceSansPro';
  font-weight: 600;
  font-style: normal;
  font-display: auto;
  src: url('/fonts/SourceSansPro-SemiBold.ttf') format('truetype');
}

@font-face {
  font-family: 'SourceSansPro';
  font-weight: 700;
  font-style: normal;
  font-display: auto;
  src: url('/fonts/SourceSansPro-Bold.ttf') format('truetype');
}
</style>
