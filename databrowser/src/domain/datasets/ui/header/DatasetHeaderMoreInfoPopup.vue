<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <PopoverCustom>
    <template #trigger>
      <PopoverCustomButton
        class="flex size-11 items-center justify-center rounded-sm border border-lightgray"
        :class="buttonClasses"
      >
        <IconInfo class="stroke-current text-dialog" />
      </PopoverCustomButton>
    </template>
    <template #container>
      <PopoverCustomPanel>
        <PopoverContent class="max-w-lg">
          <div v-if="catalogDataset != null" data-test="catalog-info">
            <div
              class="mr-1 mb-2 text-sm font-bold text-black md:w-auto md:text-base"
            >
              {{ title }}
            </div>
            <div v-if="description" class="mb-4">{{ description }}</div>
            <p
              v-if="catalogDataset.lifecycle === 'deprecated'"
              class="mb-4 rounded-sm border-l-4 border-[#ffc107] bg-[#fff3cd] px-3 py-2.5 text-sm text-[#664d03]"
            >
              {{ t('catalog.header.deprecated') }}
            </p>
            <dl class="mb-5 flex flex-col gap-2 text-sm">
              <div v-if="recordCount != null">
                <dt class="font-semibold">{{ t('catalog.header.records') }}</dt>
                <dd>{{ recordCount }}</dd>
              </div>
              <div>
                <dt class="font-semibold">
                  {{ t('catalog.header.providers') }}
                </dt>
                <dd>
                  <ul>
                    <li
                      v-for="entry in namedProviders"
                      :key="entry.provider.name"
                    >
                      {{ entry.provider.name }}
                      <template v-if="entry.closed">
                        ({{ t('catalog.header.closed')
                        }}<a
                          v-if="entry.accessRequest"
                          class="underline"
                          :href="entry.accessRequest"
                          >, {{ t('catalog.header.requestAccess') }}</a
                        >)
                      </template>
                    </li>
                  </ul>
                </dd>
              </div>
            </dl>
            <ButtonExternalLink
              :href="catalogDatasetUrl(catalogDataset.id)"
              :variant="Variant.ghost"
              class="w-full justify-center border-hint-info"
            >
              {{ t('catalog.header.details') }}
            </ButtonExternalLink>
          </div>
          <div v-else class="text-sm">
            {{ t('catalog.view.legacy') }}
          </div>
        </PopoverContent>
      </PopoverCustomPanel>
    </template>
  </PopoverCustom>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonExternalLink from '@/components/button/ButtonExternalLink.vue';
import { computeButtonClasses } from '@/components/button/styles';
import { Size, Variant } from '@/components/button/types';
import PopoverContent from '@/components/popover/PopoverContent.vue';
import PopoverCustom from '@/components/popover/PopoverCustom.vue';
import PopoverCustomButton from '@/components/popover/PopoverCustomButton.vue';
import PopoverCustomPanel from '@/components/popover/PopoverCustomPanel.vue';
import IconInfo from '@/components/svg/IconInfo.vue';
import { catalogDatasetUrl } from '@/domain/catalog/catalogApi';
import { useCatalogContextStore } from '@/domain/catalog/catalogContextStore';
import { pickLocalized } from '@/domain/catalog/localized';
import { useUserSettings } from '@/domain/user/userSettings';

const { t } = useI18n();

const buttonClasses = computeButtonClasses({
  size: Size.xs,
  variant: Variant.ghost,
});

const { catalogDataset } = storeToRefs(useCatalogContextStore());

const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

const detail = computed(() =>
  pickLocalized(catalogDataset.value?.detail, language.value)
);
const title = computed(() => detail.value?.title);
const description = computed(() => detail.value?.description);
const namedProviders = computed(() =>
  (catalogDataset.value?.providers ?? []).flatMap((entry) =>
    entry.provider ? [{ ...entry, provider: entry.provider }] : []
  )
);
const recordCount = computed(
  () => catalogDataset.value?.enhancement?.recordCount
);
</script>
