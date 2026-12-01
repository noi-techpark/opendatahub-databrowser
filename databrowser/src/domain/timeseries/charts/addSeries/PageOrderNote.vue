<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Under a list read in several pages: the API keeps no stable order between
them, so the list may miss an entry. A list of one page is exact -->
<template>
  <p class="px-4 pt-1 text-xs text-gray-700" data-test="page-order-note">
    {{ t('timeseries.charts.add.pageOrder') }}
  </p>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>
