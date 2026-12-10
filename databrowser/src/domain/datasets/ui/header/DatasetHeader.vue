<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <header class="flex flex-wrap items-center gap-2 py-1">
    <div class="flex w-full items-center justify-between gap-2 md:w-auto">
      <!-- Dataset title -->
      <DatasetHeaderSelectDataset />

      <!-- More info -->
      <DatasetHeaderMoreInfoPopup />

      <DatasetHeaderSearch
        v-if="capabilities.search"
        :disabled="search == null"
        :open="inputSearchOpen"
        class="flex md:hidden"
        @open="handleInputSearchOpen"
      />
    </div>
    <DatasetHeaderOverlay
      v-if="capabilities.search"
      :active="inputSearchOpen"
      padded
      @overlay-click="handleInputSearchOpen(false)"
    >
      <InputSearch
        :disabled="search == null"
        id="search-dataset"
        data-tour="dataset-search"
        class="md:w-80"
        :show-confirm-button="true"
        :class="[inputSearchOpen ? 'flex' : 'hidden md:flex']"
        :model-value="search?.value"
        @search="searchFor"
      />
    </DatasetHeaderOverlay>

    <div class="flex w-full items-center gap-2 md:flex-1 md:justify-between">
      <div class="flex w-full items-center gap-2 md:w-auto">
        <!-- filters button -->
        <DatasetHeaderButton
          v-if="capabilities.filters"
          :disabled="activeFilters == null"
          data-tour="dataset-filters"
          @click="openToolBoxHandler(ToolBoxSectionKey.FILTERS)"
          :label="t('datasets.header.filters')"
          :icon="OdhFilter"
          :active="isToolBoxActive(ToolBoxSectionKey.FILTERS)"
          :has-bullet="(activeFilters?.value ?? 0) > 0"
        />

        <!-- Language picker -->
        <LanguagePicker
          v-if="capabilities.languages"
          :current-language="currentLanguage"
          @language-changed="changeLanguage"
        />

        <!-- view button -->
        <ViewPicker
          v-if="capabilities.columns"
          :picked="viewChoice"
          :options="viewOptions"
          @picked-change="changeChoice($event)"
        />

        <!-- attributes button -->
        <DatasetHeaderButton
          v-if="capabilities.columns"
          @click="openToolBoxHandler(ToolBoxSectionKey.ATTRIBUTES)"
          :label="t('datasets.header.attributes')"
          :icon="OdhAttributes"
          :active="isToolBoxActive(ToolBoxSectionKey.ATTRIBUTES)"
        />

        <DatasetHeaderPinButton v-if="capabilities.pin" />

        <TagCustom
          v-if="isLegacyRoute"
          :text="t('catalog.view.legacyTag')"
          :title="t('catalog.view.legacy')"
          size="xs"
          type="yellow"
          data-test="legacy-route-tag"
        />

        <TagCustom
          v-if="viewChoice === 'generated'"
          :text="t('datasets.header.viewGeneratedConfig')"
          size="xs"
          type="yellow"
          has-dot
        />
      </div>

      <div class="flex w-auto items-center justify-between gap-2">
        <!-- add new record button -->
        <AddRecordButton
          v-if="addRecordSupported"
          class="md:flex"
          data-test="desktop-add-record-link"
        />

        <!-- export button -->
        <DatasetHeaderButton
          v-if="capabilities.export"
          @click="openToolBoxHandler(ToolBoxSectionKey.EXPORTS)"
          label="Export"
          class="md:flex"
          :icon="OdhExport"
          :active="isToolBoxActive(ToolBoxSectionKey.EXPORTS)"
        />

        <!-- actions button -->
        <ActionsLinksDropdown
          data-test="dataset-edit-link"
          :show-edit="showRecordEdit"
          :show-delete="showRecordDelete"
          :show-duplicate="showRecordDuplicate"
          :show-force-sync="showRecordForceSync"
          :show-push="showRecordPush"
          @edit="onEdit"
          @refresh="onRefresh"
          @sync="handleSync"
          @push="onPush"
          @duplicate="onDuplicate"
          @delete="onDelete"
        />
      </div>
    </div>

    <div
      v-if="userViewBaseChanged"
      class="flex w-full flex-wrap items-center gap-3 rounded-sm bg-hint-warning-secondary px-3 py-2 text-sm"
      data-test="base-changed"
    >
      <span>{{ t('catalog.view.baseChanged') }}</span>
      <button
        type="button"
        class="underline"
        @click="openToolBoxHandler(ToolBoxSectionKey.ATTRIBUTES)"
      >
        {{ t('catalog.view.review') }}
      </button>
      <button type="button" class="underline" @click="changeChoice('authored')">
        {{ t('catalog.view.reset') }}
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import InputSearch from '../../../../components/input/InputSearch.vue';
import LanguagePicker from '../../../../components/language/LanguagePicker.vue';
import TagCustom from '../../../../components/tag/TagCustom.vue';
import { useUserSettings } from '../../../user/userSettings';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { useDatasetBaseInfoStore } from '../../config/store/datasetBaseInfoStore';
import { SelectOption } from '@/components/select/types';
import { ViewChoice } from '@/domain/user/types';
import { customChoice } from '@/domain/user/viewSettings';
import { useViewSettings } from '../../config/store/useViewSettings';
import { useDatasetQueryStore } from '../../location/store/datasetQueryStore';
import { useDatasetPermissionStore } from '../../permission/store/datasetPermissionStore';
import { useDatasetViewStore } from '../../view/store/datasetViewStore';
import { useDatasetLocationStore } from '../../location/store/useDatasetLocationStore';
import AddRecordButton from './AddRecordButton.vue';
import DatasetHeaderMoreInfoPopup from './DatasetHeaderMoreInfoPopup.vue';
import DatasetHeaderOverlay from './DatasetHeaderOverlay.vue';
import DatasetHeaderSearch from './DatasetHeaderSearch.vue';
import DatasetHeaderSelectDataset from './DatasetHeaderSelectDataset.vue';
import DatasetHeaderButton from './DatasetHeaderButton.vue';
import DatasetHeaderPinButton from './DatasetHeaderPinButton.vue';
import { useToolBoxStore } from '../toolBox/toolBoxStore';
import { ToolBoxSectionKey } from '@/domain/datasets/ui/toolBox/types';
import ViewPicker from '@/components/view/ViewPicker.vue';
import OdhFilter from '@/components/svg/odh/OdhFilter.vue';
import OdhAttributes from '@/components/svg/odh/OdhAttributes.vue';
import OdhExport from '@/components/svg/odh/OdhExport.vue';
import ActionsLinksDropdown from '@/domain/datasets/ui/common/ActionsLinksDropdown.vue';
import { useEventRefreshTable } from '@/domain/datasets/ui/tableView/useTableRefresh';
import { useAuth } from '@/domain/auth/store/auth';
import { useTableViewStore } from '@/domain/datasets/ui/tableView/tableViewStore';
import { usePublisherStore } from '@/domain/publisher/publisherStore';
import { useSyncSourceStore } from '@/domain/syncData/syncSourceStore';
import { useEditStore } from '@/domain/datasets/ui/editView/store/editStore';
import { usePathsForCurrentRoute } from './usePaths';
import { useSingleRecordLoadData } from '../common/load/useSingleRecordLoadData';
import { Publisher } from '@/domain/cellComponents/components/cells/pushDataCell/types';
import { useEventDelete } from '../tableView/useTableDelete';
import { RecordActionsData } from '../tableView/types';
import { useBodyHeader } from './bodyHeader';
import { useHeaderCapabilities } from './headerCapabilities';
import { useOwnRecordNavigation } from './recordNavigation';

const toolBoxStore = useToolBoxStore();

const capabilities = useHeaderCapabilities();
const ownRecordNavigation = useOwnRecordNavigation();
const bodyHeader = useBodyHeader();
const search = computed(() => bodyHeader.value.search);
const activeFilters = computed(() => bodyHeader.value.activeFilters);

const router = useRouter();
const { currentRoute } = router;
const hash = computed(() => currentRoute.value.hash);

const datasetViewStore = useDatasetViewStore();
const { isTableView, isDetailView, isEditView, hasEditView, isNewView } =
  storeToRefs(datasetViewStore);

const { t } = useI18n();

const datasetBaseInfoStore = useDatasetBaseInfoStore();
const { isLegacyRoute } = storeToRefs(useCatalogContextStore());
const { datasetDomain, fullPath } = storeToRefs(datasetBaseInfoStore);

const inputSearchOpen = ref<boolean>();

const handleInputSearchOpen = (state: boolean) => {
  inputSearchOpen.value = state;
};

const searchFor = (term: string) => {
  if (search.value != null) {
    search.value.value = term === '' ? undefined : term;
  }
  handleInputSearchOpen(false);
};

const { addRecordSupported, editRecordSupported, deleteRecordSupported } =
  storeToRefs(useDatasetPermissionStore());

const currentLanguage = useDatasetQueryStore().handle('language');

const { updateUserSetting } = useUserSettings();

const { viewChoice, userViewBaseChanged } = storeToRefs(datasetBaseInfoStore);

const { customConfigs, setChoice } = useViewSettings(
  computed(() => datasetBaseInfoStore.viewSettingsKey)
);

const viewOptions = computed<SelectOption[]>(() => [
  { label: t('catalog.view.authored'), value: 'authored' },
  ...customConfigs.value.map((config) => ({
    label: t('catalog.view.custom', { name: config.name }),
    value: customChoice(config.id),
  })),
  { label: t('catalog.view.generated'), value: 'generated' },
]);

const changeChoice = async (value: string) => {
  // A guard may refuse the change, the picker then follows the stored choice
  await setChoice(value as ViewChoice);
};

const onRefresh = () => {
  if (isTableView.value) {
    useEventRefreshTable.emit();
  } else if (isDetailView.value) {
    refetchRecord();
  }
};
const onSync = () => {
  //TODO: implement sync all dataset
};

const isRecordView = computed(() => isDetailView.value || isEditView.value);

const auth = useAuth();
const isAuthenticated = computed(() => auth.isAuthenticated);

// The record data is only needed for the record actions in the detail and
// edit view of a configured record. In all other views (e.g. table view, or
// a body with its own record sub-bar) it must not be loaded, otherwise the
// API would be asked a second time
const skipRecordLoad = computed(
  () => isNewView.value || !isRecordView.value || ownRecordNavigation.value
);

const { data: rawRecordData, refetch: refetchRecord } = useSingleRecordLoadData(
  datasetDomain,
  fullPath,
  skipRecordLoad
);
const recordData = computed(
  () => rawRecordData.value as RecordActionsData | undefined
);

const metaId = computed(() => recordData.value?._Meta?.Id);
const metaType = computed(() => recordData.value?._Meta?.Type);
const recordSource = computed(
  () => recordData.value?.Source as string | undefined
);

const syncSourceStore = useSyncSourceStore();

const showRecordEdit = computed(
  () => isRecordView.value && editRecordSupported.value && hasEditView.value
);
const showRecordDelete = computed(
  () => isRecordView.value && deleteRecordSupported.value
);
const showRecordDuplicate = computed(
  () => isRecordView.value && addRecordSupported.value
);
const showRecordForceSync = computed(
  () =>
    isRecordView.value &&
    isAuthenticated.value &&
    syncSourceStore.hasSyncConfig(recordSource.value)
);
const showRecordPush = computed(
  () =>
    isRecordView.value &&
    isAuthenticated.value &&
    publishersWithUrl.value.length > 0
);

const { editLocation } = storeToRefs(useDatasetLocationStore());
const onEdit = () => {
  if (showRecordEdit.value && editLocation.value) {
    router.push({ ...editLocation.value, hash: hash.value });
  }
};

const onDelete = () => {
  if (metaId.value) {
    useEventDelete.emit(metaId.value);
  }
};

const { newViewPath } = usePathsForCurrentRoute();
const editStore = useEditStore();
const onDuplicate = () => {
  if (!recordData.value) return;
  const newData = JSON.parse(JSON.stringify(recordData.value));
  delete newData.id;
  delete newData._Meta;
  editStore.setAction('duplicate');
  editStore.setInitial({});
  editStore.setCurrent(newData);
  router.push(newViewPath.value);
};

const { publishers } = storeToRefs(usePublisherStore());
const publishedOn = computed(
  () => recordData.value?.PublishedOn as string[] | null | undefined
);
const publishersWithUrl = computed(() => {
  const po = publishedOn.value;
  if (!po?.length) return [];
  return publishers.value
    .filter((publisher) => po.includes(publisher.id))
    .map<Publisher>((publisher) => ({
      id: publisher.id,
      name: publisher.name,
      url: publisher.buildUrl(metaId.value, metaType.value),
    }));
});

const { openPushDialog, openSyncDialog } = useTableViewStore();
const onPush = () => {
  openPushDialog({
    id: metaId.value,
    title: 'Push data',
    publishers: publishersWithUrl.value,
  });
};

const onRecordSync = () => {
  const source = recordSource.value;
  if (source && metaType.value && metaId.value) {
    const syncUrl = syncSourceStore.buildSyncUrl(
      source,
      metaType.value,
      metaId.value
    );
    if (syncUrl) {
      openSyncDialog({
        id: metaId.value,
        title: 'Sync data',
        type: metaType.value,
        syncUrl,
      });
    }
  }
};

// In record view, the sync action should sync the current record
// In table view, it's a dataset-level sync
const handleSync = () => {
  if (isRecordView.value) {
    onRecordSync();
  } else {
    onSync();
  }
};

const changeLanguage = (value: string) => {
  updateUserSetting('preferredDatasetLanguage', value);
};

const isToolBoxActive = (sectionKey: ToolBoxSectionKey) => {
  return toolBoxStore.activeSectionKey === sectionKey;
};

const openToolBoxHandler = (sectionKey: ToolBoxSectionKey) => {
  toolBoxStore.toggleToolBoxSectionKey(sectionKey);
};
</script>
