<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <section class="flex flex-1 flex-col justify-start overflow-y-auto">
    <AreaFilterChip />
    <TableFilterHint />

    <div class="flex flex-1 overflow-y-auto">
      <div v-if="isError" class="grow">
        <LoadingError>{{ error }}</LoadingError>
      </div>
      <div
        v-else
        class="scroll-panel flex flex-1 flex-col"
        data-test="table-panel"
      >
        <TableContent
          :cols="cols"
          :rows="rows"
          :show-detail="hasDetailView"
          :record-location="recordLocation"
          :show-edit="editRecordSupported"
          :show-delete="deleteRecordSupported"
          :show-duplicate="addRecordSupported"
          :can-push="canPushRow"
          :can-force-sync="canForceSyncRow"
          :row-actions="rowActions"
          @edit="edit"
          @delete="remove"
          @refresh="refetch"
          @duplicate="duplicate"
          @push="push"
          @sync="sync"
        />
      </div>

      <TableViewToolBox :url="fullPath" :pagination="pagination" />
    </div>

    <TableFooter
      :pagination="pagination"
      :navigation="navigation"
      :record-count="catalogDataset?.enhancement?.recordCount"
    />
  </section>

  <EditListDeleteDialog
    :show-dialog="deleteDialog.isVisible"
    :title="
      deleteDialog.idsToDelete.length === 1
        ? t('datasets.editView.dialog.deleteDialog.commonTitleSingular')
        : t('datasets.editView.dialog.deleteDialog.commonTitlePlural')
    "
    :description="
      deleteDialog.idsToDelete.length === 1
        ? t('datasets.editView.dialog.deleteDialog.commonDescriptionSingular')
        : t('datasets.editView.dialog.deleteDialog.commonDescriptionPlural')
    "
    :confirm-button-disabled="isDeleting"
    :close-button-disabled="isDeleting"
    @confirm-delete="onDelete()"
    @close="closeDeleteConfirmation()"
  />
  <GoToReferenceAttributeDialog />

  <PushDataDialog
    v-if="pushDialogPayload"
    :is-open="isPushDialogOpen"
    :payload="pushDialogPayload"
  />
  <SyncDataDialog
    v-if="syncDialogPayload"
    :is-open="isSyncDialogOpen"
    :payload="syncDialogPayload"
  />
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import AreaFilterChip from '@/domain/catalog/ui/AreaFilterChip.vue';
import LoadingError from '@/components/loading/LoadingError.vue';
import TableContent from './TableContent.vue';
import TableFooter from './TableFooter.vue';
import TableFilterHint from './filter/TableFilterHint.vue';
import { useTableLoad } from './load/useTableLoad';
import { useTableViewRouteQueryStore } from './tableViewRouteQueryStore';
import EditListDeleteDialog from '../../../cellComponents/components/utils/editList/dialogs/EditListDeleteDialog.vue';
import TableViewToolBox from './toolBox/TableViewToolBox.vue';
import { useTableDelete } from './useTableDelete';
import GoToReferenceAttributeDialog from '../common/dialogs/goToReferenceAttributeDialog/GoToReferenceAttributeDialog.vue';
import PushDataDialog from '@/domain/cellComponents/components/cells/pushDataCell/PushDataDialog.vue';
import SyncDataDialog from '@/domain/cellComponents/components/cells/syncDataConfigCell/SyncDataDialog.vue';
import { useTableViewStore } from '@/domain/datasets/ui/tableView/tableViewStore';
import { useAuth } from '@/domain/auth/store/auth.ts';
import { useEventRefreshTable } from './useTableRefresh';
import { useTableFilterStore } from './filter/tableFilterStore';
import { useDatasetQueryStore } from '../../location/store/datasetQueryStore';
import { useExportUrl } from '../toolBox/export/exportUrl';
import { provideBodyHeader } from '@/domain/datasets/ui/header/bodyHeader';
import { searchQueryKey } from '@/domain/catalog/routeKeys';
import { useCatalogContextStore } from '@/domain/catalog/catalogContextStore';
import { useDatasetPermissionStore } from '../../permission/store/datasetPermissionStore';
import { useNavigationStore } from '../../navigation/useNavigationStore';
import { useRecordActions } from './useRecordActions';
import { RecordActionsData } from './types';
import {
  rowActionsOf,
  useRowActionRegistry,
} from './rowActions/registerRowActions';
import { useDatasetViewStore } from '../../view/store/datasetViewStore';
import { isTableViewConfig } from '../../view/types';

const { t } = useI18n();

const tableFilterStore = useTableFilterStore();

provideBodyHeader({
  search: useDatasetQueryStore().handle(searchQueryKey),
  activeFilters: computed(() => tableFilterStore.tableFilters.length),
  exportUrl: useExportUrl(),
});

const {
  cols,
  rows,
  pagination,
  isError,
  error,
  hasDetailView,
  editRecordSupported,
  deleteRecordSupported,
  fullPath,
  refetch,
} = useTableLoad();

const { addRecordSupported } = storeToRefs(useDatasetPermissionStore());
const { catalogDataset } = storeToRefs(useCatalogContextStore());
const { navigation } = storeToRefs(useNavigationStore());

const {
  recordLocation,
  edit,
  remove,
  duplicate,
  canPush,
  push,
  canForceSync,
  sync,
} = useRecordActions();

const { view } = storeToRefs(useDatasetViewStore());
const rowActionRegistry = useRowActionRegistry();
const rowActions = computed(() =>
  rowActionsOf(
    rowActionRegistry,
    isTableViewConfig(view.value) ? view.value.rowActions : []
  )
);

// Reload table data when requested, e.g. by the refresh action in the header
useEventRefreshTable.on(() => refetch());

const tableViewStore = useTableViewStore();
const {
  isPushDialogOpen,
  pushDialogPayload,
  isSyncDialogOpen,
  syncDialogPayload,
} = storeToRefs(tableViewStore);

const auth = useAuth();
const isAuthenticated = computed(() => auth.isAuthenticated);
const canForceSyncRow = (row: RecordActionsData) =>
  isAuthenticated.value && canForceSync(row);
const canPushRow = (row: RecordActionsData) =>
  isAuthenticated.value && canPush(row);

const { deleteDialog, onDelete, isDeleting, closeDeleteConfirmation } =
  useTableDelete(fullPath, refetch);

// Store TableView route query in a store for later use e.g. in DetailView
// to keep the query params when switching between DetailView and TableView.
const { currentRoute } = useRouter();
const { setRouteQuery } = useTableViewRouteQueryStore();
watch(currentRoute, ({ query }) => setRouteQuery(query), { immediate: true });
</script>
