<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The table before a distribution is chosen: what to do, and the picker,
its search in focus. Choosing opens that distribution's table -->
<template>
  <AppLayout :show-app-footer="false">
    <ContentDivider />
    <div class="flex border-b border-gray-300 px-3 py-2 md:px-4">
      <ViewSwitch current="table" />
    </div>
    <main class="flex min-h-0 flex-1 flex-col overflow-y-auto bg-gray-50">
      <div
        class="m-3 rounded-sm border border-dashed border-gray-400 bg-white p-6 text-center md:m-4"
        data-test="table-empty"
      >
        <h1 class="font-semibold">{{ t('catalog.pick.title') }}</h1>
        <p class="mt-1 text-sm text-gray-700">{{ t('catalog.pick.hint') }}</p>
      </div>
      <section
        class="mx-3 mb-4 w-auto max-w-2xl rounded-sm border border-gray-300 bg-white p-4 md:mx-auto md:w-full"
      >
        <DatasetPicker autofocus />
      </section>
    </main>
  </AppLayout>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ContentDivider from '@/components/content/ContentDivider.vue';
import DatasetPicker from '@/domain/catalog/ui/DatasetPicker.vue';
import ViewSwitch from '@/domain/home/ui/ViewSwitch.vue';
import AppLayout from '@/layouts/AppLayout.vue';

const { t } = useI18n();
</script>
