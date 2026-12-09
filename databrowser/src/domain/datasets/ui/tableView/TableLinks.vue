<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    :class="
      single
        ? 'grid grid-cols-1 gap-2 text-green-400'
        : 'grid grid-cols-2 gap-2 text-green-400'
    "
  >
    <DetailsLink
      v-if="detailLocation != null"
      :to="detailLocation"
      :title="t('datasets.listView.viewLinks.detail.title')"
      data-test="dataset-detail-link"
      data-tour="row-open"
    >
      <IconEye class="grow stroke-current" />
      <span class="text-3xs uppercase">
        {{ t('datasets.listView.viewLinks.detail.short') }}
      </span>
    </DetailsLink>
    <DetailsLinksDropdown
      :id="recordId"
      :showDelete="showDelete"
      :showEdit="showEdit"
      :showForceSync="showForceSync"
      :showPush="showPush"
      :showDuplicate="showDuplicate"
      :row-actions="rowActions"
      :title="t('datasets.listView.viewLinks.edit.title')"
      data-test="dataset-edit-link"
      @edit="emit('edit')"
      @delete="emit('delete')"
      @refresh="emit('refresh')"
      @duplicate="emit('duplicate')"
      @push="emit('push')"
      @sync="emit('sync')"
      @row-action="emit('rowAction', $event)"
    >
    </DetailsLinksDropdown>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { RouteLocationRaw } from 'vue-router';
import IconEye from '@/components/svg/IconEye.vue';
import { RecordId } from '@/domain/datasets/types';
import DetailsLink from './details/DetailsLink.vue';
import DetailsLinksDropdown from './details/DetailsLinksDropdown.vue';
import { RowAction } from './types';

const { t } = useI18n();

defineProps<{
  recordId: RecordId;
  detailLocation?: RouteLocationRaw;
  showEdit: boolean;
  showDelete: boolean;
  showDuplicate: boolean;
  showForceSync: boolean;
  showPush: boolean;
  rowActions: RowAction[];
  // The row is the link to its record, so the actions are all this holds
  single?: boolean;
}>();

const emit = defineEmits<{
  edit: [];
  delete: [];
  refresh: [];
  duplicate: [];
  push: [];
  sync: [];
  rowAction: [action: RowAction];
}>();
</script>
