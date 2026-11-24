<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <section
    class="m-4 flex max-w-2xl flex-col gap-3 rounded-sm border border-lightgray p-4"
    data-test="no-view-configured"
  >
    <h2 class="text-lg font-bold text-black">
      {{ t('catalog.noView.title', { key: registryKey }) }}
    </h2>
    <p class="text-dialog">{{ t('catalog.noView.description') }}</p>
    <p v-if="reason != null" class="text-dialog">
      {{ t('catalog.noView.reason', { reason }) }}
    </p>
    <div class="flex flex-wrap items-center gap-4">
      <ButtonCustom
        :size="Size.xs"
        data-test="use-generated-view"
        @click="viewSettings.setChoice('generated')"
      >
        {{ t('catalog.noView.generate') }}
      </ButtonCustom>
      <a
        v-if="distributionId != null"
        class="underline"
        :href="catalogDistributionUrl(distributionId)"
      >
        {{ t('catalog.noView.openInCatalog') }}
      </a>
    </div>
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size } from '@/components/button/types';
import { catalogDistributionUrl } from '@/domain/catalog/catalogApi';
import { useCatalogContextStore } from '@/domain/catalog/catalogContextStore';
import { acknowledgedGaps } from '../../config/registry/viewRegistry';
import { useDatasetBaseInfoStore } from '../../config/store/datasetBaseInfoStore';
import { useViewSettings } from '../../config/store/useViewSettings';

const props = defineProps<{ registryKey: string }>();

const { t } = useI18n();

const { distributionId } = storeToRefs(useCatalogContextStore());
const { viewSettingsKey } = storeToRefs(useDatasetBaseInfoStore());
const viewSettings = useViewSettings(viewSettingsKey);

const reason = computed(() => acknowledgedGaps[props.registryKey]);
</script>
