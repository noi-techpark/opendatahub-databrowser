<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <AppLayout>
    <ContentAlignmentX>
      <section class="mx-auto my-10 flex max-w-2xl flex-col gap-4">
        <h1 class="text-2xl font-bold text-black">
          {{ t('catalog.picker.title') }}
        </h1>
        <p class="text-dialog">{{ t('catalog.picker.intro') }}</p>
        <DatasetPicker />
      </section>
    </ContentAlignmentX>
  </AppLayout>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '../components/content/ContentAlignmentX.vue';
import DatasetPicker from '../domain/catalog/ui/DatasetPicker.vue';
import AppLayout from '../layouts/AppLayout.vue';

const { t } = useI18n();
</script>
