<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One tab per entity type of the archive that holds entities, with its count; while a search
is on, the count of its hits, and types without hits fade. The jump list at the left of the bar
holds every type, to find one among dozens by typing; on a phone it replaces the strip -->
<template>
  <ContentDivider />
  <nav
    ref="nav"
    class="flex flex-col gap-2 bg-gray-50 py-2 text-sm md:h-13.5 md:flex-row md:items-center md:gap-0 md:py-0"
    :aria-label="t('viewers.transit.tabs.label')"
    data-test="transit-type-tabs"
  >
    <div class="shrink-0 px-4 md:w-72 md:pr-2">
      <SelectCombobox
        :model-value="active"
        :options="jumpOptions"
        :label="t('viewers.transit.tabs.jump')"
        :placeholder="t('viewers.transit.tabs.jump')"
        :no-results="t('viewers.transit.tabs.noType')"
        data-test="transit-type-jump"
        data-tour="transit-type-jump"
        @update:model-value="jump"
      />
    </div>
    <TabScroller
      class="min-w-0 flex-1 max-md:hidden"
      :start-label="t('viewers.transit.tabs.scrollStart')"
      :end-label="t('viewers.transit.tabs.scrollEnd')"
    >
      <ContentAlignmentX class="flex h-full items-center gap-1">
        <template v-for="(type, index) in offered" :key="type.name">
          <span
            v-if="
              isNodeType(type) &&
              (index === 0 || !isNodeType(offered[index - 1]))
            "
            class="mr-1 ml-3 border-l border-gray-300 pl-3 text-xs text-gray-700"
            :title="t('viewers.transit.tabs.untypedHint')"
            >{{ t('viewers.transit.tabs.untyped') }}</span
          >
          <TabLink
            :label="`${type.title} ${countOf(type)}`"
            fill
            :to="tabLocation(type.name)"
            :active="type.name === active"
            :aria-current="type.name === active ? 'page' : undefined"
            :class="{
              'opacity-50': search != null && !(search.counts[type.name] > 0),
              italic: isNodeType(type),
            }"
            :data-test="`transit-tab-${type.name}`"
            :data-tour="`transit-tab-${type.name}`"
          />
        </template>
      </ContentAlignmentX>
    </TabScroller>
  </nav>
  <ContentDivider />
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter, type RouteLocationRaw } from 'vue-router';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import ContentDivider from '@/components/content/ContentDivider.vue';
import SelectCombobox from '@/components/select/SelectCombobox.vue';
import TabLink from '@/components/tab/TabLink.vue';
import TabScroller from '@/components/tab/TabScroller.vue';
import type { SearchResult, TypeDescriptor } from './api/types';
import { countText } from './present';
import { isNodeType } from './listConfig';

const props = defineProps<{
  types: TypeDescriptor[];
  active?: string;
  search?: SearchResult;
  tabLocation: (type: string) => RouteLocationRaw;
}>();

const { t, locale } = useI18n();

// A type the archive holds no entity of has nothing to open, unless it is
// the one on the page
const offered = computed(() =>
  props.types.filter((type) => type.count > 0 || type.name === props.active)
);

// A type without name fields has no search count
const countOf = (type: TypeDescriptor) => {
  if (props.search == null)
    return countText(t, locale.value, type.count, false);
  const hits = props.search.counts[type.name];
  return hits == null
    ? ''
    : countText(
        t,
        locale.value,
        hits,
        props.search.estimated.includes(type.name)
      );
};

const router = useRouter();

const jumpOptions = computed(() =>
  offered.value.map((type) => ({
    value: type.name,
    label: type.title,
    hint: countOf(type),
  }))
);

const jump = (type: string) => router.push(props.tabLocation(type));

// The active tab is scrolled into view
const nav = useTemplateRef<HTMLElement>('nav');
const reveal = () =>
  nextTick(() =>
    nav.value
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' })
  );
onMounted(reveal);
watch(() => props.active, reveal);
</script>
