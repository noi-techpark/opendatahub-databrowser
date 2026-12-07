<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <AppLayout v-if="problem != null">
    <ContentAlignmentX>
      <section class="mx-auto my-10 flex max-w-2xl flex-col gap-4">
        <AlertError
          v-if="problem.kind === 'not-found'"
          :title="t('catalog.page.notFound', { id: catalogDatasetId })"
        >
        </AlertError>

        <template v-else>
          <AlertError
            :title="
              problem.kind === 'unsupported-nature'
                ? t('catalog.page.unsupportedNature', problem)
                : problem.kind === 'unsupported-format'
                  ? t('catalog.page.unsupportedFormat', problem)
                  : t('catalog.page.unsupported', problem)
            "
          >
            {{ t('catalog.page.unsupportedHint') }}
          </AlertError>
          <a
            class="underline"
            :href="catalogDatasetUrl(catalogDatasetId ?? '')"
            data-test="open-in-catalog"
          >
            {{ t('catalog.picker.openInCatalog') }}
          </a>
        </template>

        <InternalLink to="/">{{
          t('catalog.page.backToCollections')
        }}</InternalLink>
      </section>
    </ContentAlignmentX>
  </AppLayout>
  <slot v-else></slot>
</template>

<script setup lang="ts">
import { AxiosError } from 'axios';
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AlertError from '../../../components/alert/AlertError.vue';
import ContentAlignmentX from '../../../components/content/ContentAlignmentX.vue';
import InternalLink from '../../../components/link/InternalLink.vue';
import AppLayout from '../../../layouts/AppLayout.vue';
import { catalogDatasetUrl } from '../catalogApi';
import { useCatalogContextStore } from '../catalogContextStore';
import {
  UnsupportedCatalogDatasetError,
  UnsupportedResolution,
} from '../catalogDatasetRoute';

type Problem = { kind: 'not-found' } | UnsupportedResolution;

const { t } = useI18n();

const { catalogDatasetId, catalogDatasetError, targetError } = storeToRefs(
  useCatalogContextStore()
);

// Everything else, including a catalog that cannot be reached, is shown by the
// dataset layout around the slot
const problem = computed<Problem | undefined>(() => {
  const error = catalogDatasetError.value;
  if (error instanceof AxiosError && error.response?.status === 404) {
    return { kind: 'not-found' };
  }
  if (targetError.value instanceof UnsupportedCatalogDatasetError) {
    return targetError.value.resolution;
  }
  return undefined;
});
</script>
