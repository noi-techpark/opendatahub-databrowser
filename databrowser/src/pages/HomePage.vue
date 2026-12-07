<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <AppLayout fill>
    <h1 class="sr-only">{{ t('home.title') }}</h1>
    <HomeLayout v-model:rail-open="railOpen" :summary="summary">
      <template #switch>
        <ViewSwitch current="map" />
      </template>
      <template #search>
        <HomeSearch
          v-model="home.query.value"
          @select-entry="home.selection.selectEntry"
          @open-collection="home.openCollection"
          @open-catalog-dataset="home.openCatalogDataset"
          @open-location="(location) => router.push(location)"
          @show-live="home.showCatalogDataset"
        />
      </template>
      <template #rail>
        <p
          v-if="loadFailed"
          class="px-4 py-3 text-sm text-hint-error"
          data-test="home-rail-error"
        >
          {{ t('home.rail.error') }}
        </p>
        <p v-else-if="!loaded" class="px-4 py-3 text-sm text-gray-700">
          {{ t('home.rail.loading') }}
        </p>
        <HomeRail
          v-else
          v-model:category="category"
          v-model:open="open"
          :collections="home.collections.data.value!"
          :catalog-datasets="home.catalogDatasets.data.value!"
          :enabled="home.enabled.value"
          :live-ids="home.liveIds.value"
          :colors="colors"
          :language="home.language.value"
          :reveal="home.revealed.value"
          @update:enabled="home.setEnabled"
        />
      </template>
      <HomeMap :home="home" :phone="phone" />
    </HomeLayout>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import HomeLayout from '@/domain/home/ui/HomeLayout.vue';
import HomeMap from '@/domain/home/ui/HomeMap.vue';
import HomeRail from '@/domain/home/ui/HomeRail.vue';
import HomeSearch from '@/domain/home/ui/HomeSearch.vue';
import ViewSwitch from '@/domain/home/ui/ViewSwitch.vue';
import { useHome } from '@/domain/home/useHome';
import { useNarrowScreen } from '@/domain/home/useNarrowScreen';
import AppLayout from '@/layouts/AppLayout.vue';

const { t } = useI18n();

const router = useRouter();

const phone = useNarrowScreen();

const home = useHome();

const category = home.url.model('category');

const open = home.url.model('open');

// A phone's sheet is closed over the rail; showing a row there opens it
const railOpen = ref(false);

watch(home.revealed, (revealed) => {
  if (revealed != null) railOpen.value = true;
});

const loaded = computed(
  () =>
    home.collections.data.value != null &&
    home.catalogDatasets.data.value != null
);

const loadFailed = computed(
  () => home.collections.isError.value || home.catalogDatasets.isError.value
);

const colors = computed(() =>
  Object.fromEntries(
    home.drawn.value.layers
      .flatMap((layer) => [layer, ...(layer.children ?? [])])
      .map((layer) => [layer.id, layer.color!])
  )
);

const summary = computed(() =>
  t('home.rail.summary', home.drawn.value.layers.length)
);
</script>
