// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { Publisher } from '@/domain/cellComponents/components/cells/pushDataCell/types';
import { usePublisherStore } from '@/domain/publisher/publisherStore';
import { useSyncSourceStore } from '@/domain/syncData/syncSourceStore';
import { useDatasetBaseInfoStore } from '../../config/store/datasetBaseInfoStore';
import { computeSingleRecordLocations } from '../../location/datasetViewLocation';
import { RecordId } from '../../types';
import { useEditStore } from '../editView/store/editStore';
import { usePathsForCurrentRoute } from '../header/usePaths';
import { useTableViewStore } from './tableViewStore';
import { RecordActionsData, RecordLocation } from './types';
import { useEventDelete } from './useTableDelete';

/**
 * The record links and the fixed row actions of a configured table: what
 * TableContent's row emits lead to.
 */
export const useRecordActions = () => {
  const router = useRouter();
  const { datasetDomain, datasetPath, datasetQuery } = storeToRefs(
    useDatasetBaseInfoStore()
  );

  const locationsOf = (recordId: RecordId) =>
    computeSingleRecordLocations(
      datasetDomain.value,
      datasetPath.value,
      datasetQuery.value?.raw,
      recordId
    );

  // Every record of a table has a detail location once the table's dataset
  // is known
  const recordLocation = computed<RecordLocation | undefined>(() =>
    datasetDomain.value == null || datasetPath.value == null
      ? undefined
      : (recordId) => locationsOf(recordId).detailLocation!
  );

  const edit = (recordId: RecordId) => {
    const { editLocation } = locationsOf(recordId);
    if (editLocation != null) {
      router.push({ ...editLocation, hash: router.currentRoute.value.hash });
    }
  };

  const remove = (recordId: RecordId) => useEventDelete.emit(recordId);

  const { newViewPath } = usePathsForCurrentRoute();
  const editStore = useEditStore();
  const duplicate = (row: RecordActionsData) => {
    const newData = JSON.parse(JSON.stringify(row));
    delete newData.id;
    delete newData._Meta;
    editStore.setAction('duplicate');
    editStore.setInitial({});
    editStore.setCurrent(newData);
    router.push(newViewPath.value);
  };

  const { publishers } = storeToRefs(usePublisherStore());
  const { openPushDialog, openSyncDialog } = useTableViewStore();
  const publishersOf = (row: RecordActionsData): Publisher[] => {
    const publishedOn = row.PublishedOn as string[] | null | undefined;
    if (!publishedOn?.length) return [];
    return publishers.value
      .filter((publisher) => publishedOn.includes(publisher.id))
      .map<Publisher>((publisher) => ({
        id: publisher.id,
        name: publisher.name,
        url: publisher.buildUrl(row._Meta?.Id, row._Meta?.Type),
      }));
  };
  // A record is pushed only to the publishers it is configured for
  const canPush = (row: RecordActionsData) => publishersOf(row).length > 0;
  const push = (row: RecordActionsData) => {
    openPushDialog({
      id: row._Meta?.Id,
      title: 'Push data',
      publishers: publishersOf(row),
    });
  };

  const syncSourceStore = useSyncSourceStore();
  const canForceSync = (row: RecordActionsData) =>
    syncSourceStore.hasSyncConfig(row.Source);
  const sync = (row: RecordActionsData) => {
    const id = row._Meta?.Id;
    const type = row._Meta?.Type;
    if (row.Source && type && id) {
      const syncUrl = syncSourceStore.buildSyncUrl(row.Source, type, id);
      if (syncUrl) {
        openSyncDialog({ id, title: 'Sync data', type, syncUrl });
      }
    }
  };

  return {
    recordLocation,
    edit,
    remove,
    duplicate,
    canPush,
    push,
    canForceSync,
    sync,
  };
};
