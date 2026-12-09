<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <PopoverCustom v-bind="narrow ? { class: 'min-w-0' } : {}">
    <template #trigger>
      <PopoverCustomButton
        class="flex h-11 w-full items-center justify-between gap-2 rounded-sm border border-lightgray px-3 text-left md:w-64"
        data-test="dataset-selector"
        data-tour="dataset-selector"
      >
        <span class="flex min-w-0 flex-col leading-tight">
          <span class="truncate text-xs font-normal text-dialog">
            {{ collectionTitle ?? t('catalog.picker.button') }}
          </span>
          <span class="truncate font-bold text-black">
            {{ catalogDatasetTitle ?? t('catalog.picker.title') }}
          </span>
        </span>
        <IconArrowDown class="size-3 shrink-0" />
      </PopoverCustomButton>
    </template>
    <template #container>
      <PopoverCustomPanel :has-close-button="false" v-slot="{ close }">
        <PopoverContent class="w-[min(32rem,90vw)]">
          <CollectionPicker
            class="max-h-[29rem]"
            :current-collection-id="catalogDataset?.collectionId"
            :current-catalog-dataset-id="catalogDataset?.id"
            @opened="close()"
          />
        </PopoverContent>
      </PopoverCustomPanel>
    </template>
  </PopoverCustom>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import PopoverContent from '@/components/popover/PopoverContent.vue';
import PopoverCustom from '@/components/popover/PopoverCustom.vue';
import PopoverCustomButton from '@/components/popover/PopoverCustomButton.vue';
import PopoverCustomPanel from '@/components/popover/PopoverCustomPanel.vue';
import IconArrowDown from '@/components/svg/IconArrowDown.vue';
import { useCatalogContextStore } from '@/domain/catalog/catalogContextStore';
import { pickLocalized } from '@/domain/catalog/localized';
import { useNarrowScreen } from '@/components/utils/useNarrowScreen';
import CollectionPicker from '@/domain/catalog/ui/CollectionPicker.vue';
import { useUserSettings } from '@/domain/user/userSettings';
import { useDatasetBaseInfoStore } from '../../config/store/datasetBaseInfoStore';

const { t } = useI18n();

// On a phone the popover is the flex item of the header row: without
// min-w-0 a long title widens it and pushes the info button off screen
const narrow = useNarrowScreen();

const { catalogDataset, collection } = storeToRefs(useCatalogContextStore());
const { description } = storeToRefs(useDatasetBaseInfoStore());

const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

const collectionTitle = computed(
  () => pickLocalized(collection.value?.detail, language.value)?.title
);

// A legacy route without a catalog dataset falls back to the config's title
const catalogDatasetTitle = computed(
  () =>
    pickLocalized(catalogDataset.value?.detail, language.value)?.title ??
    description.value?.title
);
</script>
