<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <DatasetHeaderButton
    v-if="consoleUrl && isTableView"
    :label="t('datasets.header.pin')"
    :icon="OdhPin"
    :href="link"
    target="_blank"
    :unavailable="link == null"
    :aria-label="
      link == null
        ? t('datasets.header.pinToDashboard')
        : t('datasets.header.pinToDashboardNewTab')
    "
    :description="link == null ? t('datasets.header.pinTooLong') : null"
    :title="link == null ? t('datasets.header.pinTooLong') : null"
    data-test="pin-to-dashboard"
  />
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import OdhPin from '@/components/svg/odh/OdhPin.vue';
import { consoleUrl } from '@/config/utils';
import { useCatalogContextStore } from '@/domain/catalog/catalogContextStore';
import { pickLocalized } from '@/domain/catalog/localized';
import { tableViewPinLink, withoutTrailingSlash } from '@/domain/pin/pinLink';
import { useUserSettings } from '@/domain/user/userSettings';
import { useDatasetBaseInfoStore } from '../../config/store/datasetBaseInfoStore';
import { useDatasetViewStore } from '../../view/store/datasetViewStore';
import DatasetHeaderButton from './DatasetHeaderButton.vue';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();

const { isTableView } = storeToRefs(useDatasetViewStore());
const { dataset, distribution } = storeToRefs(useCatalogContextStore());
const { description } = storeToRefs(useDatasetBaseInfoStore());
const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

// The titles the header shows, dataset and distribution side by side, so the
// distributions of one dataset pin under different names; a legacy route
// without a catalog distribution has neither title
const label = computed(() => {
  const datasetTitle = pickLocalized(
    dataset.value?.detail,
    language.value
  )?.title;
  const distributionTitle = pickLocalized(
    distribution.value?.detail,
    language.value
  )?.title;
  if (datasetTitle && distributionTitle && datasetTitle !== distributionTitle)
    return `${datasetTitle} – ${distributionTitle}`;
  return (
    datasetTitle ??
    distributionTitle ??
    description.value?.title ??
    distribution.value?.id ??
    (route.path.split('/').filter(Boolean).pop() || t('datasets.header.pin'))
  );
});

// The route's full path is re-resolved so that the link carries the current
// filters, sort, search and language, and the origin and base of the app
const link = computed(() =>
  consoleUrl
    ? tableViewPinLink(consoleUrl, {
        label: label.value,
        url:
          window.location.origin +
          withoutTrailingSlash(router.resolve(route.fullPath).href),
      })
    : undefined
);
</script>
