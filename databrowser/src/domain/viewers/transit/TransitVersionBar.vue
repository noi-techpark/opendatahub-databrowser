<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One quiet line: when the archive was loaded, with its version in the popup,
and the layers that compose its descriptor; a layer opens what it adds -->
<template>
  <ContentAlignmentX
    class="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5 text-xs text-gray-700"
    data-test="transit-version"
  >
    <PopoverCustom has-arrow>
      <template #trigger>
        <PopoverCustomButton
          class="rounded-sm underline decoration-dotted underline-offset-2 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
          :title="t('viewers.transit.version.info')"
          data-test="transit-version-info"
        >
          {{
            t('viewers.transit.version.loaded', {
              at: formatDateTimeText(version.loadedAt),
            })
          }}
        </PopoverCustomButton>
      </template>
      <template #container>
        <PopoverCustomPanel>
          <PopoverContent class="max-w-xs text-sm">
            <p class="font-semibold">
              {{ t('viewers.transit.version.label') }}
            </p>
            <p class="font-mono text-xs break-all">{{ version.version }}</p>
          </PopoverContent>
        </PopoverCustomPanel>
      </template>
    </PopoverCustom>
    <span aria-hidden="true">·</span>
    <span class="flex flex-wrap items-center gap-1">
      <template v-for="(layer, index) in version.layers" :key="layer.id">
        <span v-if="index > 0" aria-hidden="true">+</span>
        <PopoverCustom has-arrow>
          <template #trigger>
            <PopoverCustomButton
              class="rounded-sm border border-gray-300 bg-white px-1.5 py-0.5 hover:border-green-500 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
              :data-test="`transit-layer-${layer.id}`"
            >
              {{ layer.title }}
            </PopoverCustomButton>
          </template>
          <template #container>
            <PopoverCustomPanel>
              <PopoverContent class="max-w-xs text-sm">
                <p class="font-semibold">{{ layer.title }}</p>
                <p class="text-xs text-gray-700">
                  {{ t(`viewers.transit.version.${layer.kind}`) }} ·
                  {{ layer.id }} {{ layer.version }}
                </p>
                <p class="mt-2">{{ layer.adds }}</p>
                <p class="mt-2 text-xs text-gray-700">
                  {{
                    t('viewers.transit.version.types', {
                      count: typedBy(layer.id),
                    })
                  }}
                </p>
              </PopoverContent>
            </PopoverCustomPanel>
          </template>
        </PopoverCustom>
      </template>
    </span>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import { formatDateTimeText } from '@/components/utils/dateTime';
import PopoverContent from '@/components/popover/PopoverContent.vue';
import PopoverCustom from '@/components/popover/PopoverCustom.vue';
import PopoverCustomButton from '@/components/popover/PopoverCustomButton.vue';
import PopoverCustomPanel from '@/components/popover/PopoverCustomPanel.vue';
import type { GraphVersion } from './api/types';

const props = defineProps<{ version: GraphVersion }>();

const { t } = useI18n();

const typedBy = (layer: string) =>
  props.version.types.filter((type) => type.present && type.layer === layer)
    .length;
</script>
