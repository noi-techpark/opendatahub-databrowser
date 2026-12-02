<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The table before a distribution is chosen: a view to choose data in the
look of discovery's dataset search, so moving between the two reads as one
product. A search, facets counted from the catalog lists, the recent picks
and the categories while nothing is searched, and the datasets with their
distributions; a pick is staged and the bar below opens its table. What is
searched and chosen lives in the address -->
<template>
  <AppLayout :show-app-footer="false">
    <ContentDivider />
    <div class="flex border-b border-gray-300 px-3 py-2 md:px-4">
      <ViewSwitch current="table" />
    </div>
    <div class="flex min-h-0 flex-1 flex-col bg-surface">
      <main class="min-h-0 flex-1 overflow-y-auto" data-test="choose-data">
        <section class="border-b border-line">
          <div :class="[containerPadding, 'flex flex-col gap-4 py-5 sm:py-7']">
            <div>
              <h1 class="text-title">{{ t('catalog.choose.title') }}</h1>
              <p class="text-ui text-ink-muted" data-test="table-empty">
                {{ t('catalog.choose.hint') }}
              </p>
            </div>
            <SearchBar
              ref="searchBar"
              v-model:query="draft"
              :placeholder="t('catalog.choose.placeholder')"
              :input-label="t('catalog.choose.placeholder')"
              :submit-label="t('catalog.choose.submit')"
              data-test="choose-search"
              @submit="setQuery"
            />
            <ActiveFilters
              :filters="chips"
              :heading="t('catalog.choose.activeFilters')"
              :clear-label="t('catalog.choose.clearAll')"
              :remove-label="t('catalog.choose.removeFilter')"
              @remove="removeChip"
              @clear="clearAll"
            />
          </div>
        </section>

        <p
          v-if="isLoading"
          :class="[containerPadding, 'py-6 text-ui text-ink-muted']"
        >
          {{ t('catalog.picker.loading') }}
        </p>
        <p
          v-else-if="error != null"
          :class="[containerPadding, 'py-6 text-ui text-danger']"
        >
          {{ t('catalog.picker.error') }}
        </p>
        <FilterLayout
          v-else
          :filter-count="activeCount"
          :filters-label="t('catalog.choose.filters')"
          :apply-label="t('catalog.choose.showResults')"
        >
          <template #filters>
            <ChooseDataFilters
              :options="options"
              :state="state"
              @toggle="toggle"
            />
          </template>

          <div
            :class="[
              containerPadding,
              'flex min-w-0 flex-1 flex-col gap-6 py-6',
            ]"
          >
            <template v-if="browsing">
              <section
                v-if="recents.length > 0"
                class="flex flex-col gap-3"
                data-test="choose-recent"
              >
                <SectionHeading :title="t('catalog.choose.recent')" />
                <ul class="flex flex-wrap gap-1.5">
                  <li
                    v-for="pick in recents"
                    :key="pick.option.id"
                    class="max-w-full"
                  >
                    <ChoiceChip
                      class="max-w-full"
                      :selected="staged === pick.option.id"
                      :title="pick.option.title"
                      @update:selected="
                        stage(
                          staged === pick.option.id ? undefined : pick.option.id
                        )
                      "
                      @dblclick="open(pick.option.id)"
                      @keydown.enter.prevent="open(pick.option.id)"
                    >
                      <span class="min-w-0 truncate"
                        >{{ pick.dataset.title }} ·
                        {{ pick.option.title }}</span
                      >
                    </ChoiceChip>
                  </li>
                </ul>
              </section>
              <section
                class="flex flex-col gap-3"
                data-test="choose-categories"
              >
                <SectionHeading :title="t('catalog.choose.byCategory')" />
                <ul
                  class="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4"
                >
                  <li v-for="tile in categoryTiles" :key="tile.value">
                    <CategoryTile
                      :title="tile.title"
                      :href="tile.href"
                      :count-label="tile.count"
                    />
                  </li>
                </ul>
              </section>
            </template>

            <p
              class="text-ui text-ink-muted"
              aria-live="polite"
              data-test="choose-count"
            >
              <strong class="text-ink">{{
                t('catalog.picker.datasetCount', found.length)
              }}</strong>
            </p>

            <EmptyState v-if="found.length === 0">
              {{ t('catalog.choose.empty') }}
              <template #action>
                <Button @click="clearAll">{{
                  t('catalog.choose.clearAll')
                }}</Button>
              </template>
            </EmptyState>
            <ul
              v-else
              class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4"
            >
              <li v-for="match in found" :key="match.dataset.id">
                <DatasetChoiceCard
                  :match="match"
                  :words="words"
                  :staged="staged"
                  @stage="stage"
                  @open="open"
                />
              </li>
            </ul>
          </div>
        </FilterLayout>
      </main>

      <ActionBar
        :sticky="false"
        :class="[containerPadding, 'shrink-0']"
        data-test="choose-bar"
      >
        <p class="text-ui" aria-live="polite">
          <template v-if="stagedPick">
            <strong>{{ stagedPick.option.title }}</strong>
            <span class="text-ink-muted">
              · {{ stagedPick.dataset.title }}</span
            >
          </template>
          <span v-else class="text-ink-muted">{{
            t('catalog.choose.pickHint')
          }}</span>
        </p>
        <template #actions>
          <Button
            :disabled="stagedPick == null"
            data-test="choose-show"
            @click="stagedPick && open(stagedPick.option.id)"
          >
            {{ t('catalog.choose.showInTable') }}
          </Button>
        </template>
      </ActionBar>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import {
  ActionBar,
  ActiveFilters,
  Button,
  CategoryTile,
  ChoiceChip,
  containerPadding,
  EmptyState,
  FilterLayout,
  provideLinkComponent,
  SearchBar,
  SectionHeading,
} from 'opendatahub-vue-design';
import { onMounted, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import ContentDivider from '@/components/content/ContentDivider.vue';
import ChooseDataFilters from '@/domain/catalog/ui/ChooseDataFilters.vue';
import DatasetChoiceCard from '@/domain/catalog/ui/DatasetChoiceCard.vue';
import { useChooseData } from '@/domain/catalog/useChooseData';
import ViewSwitch from '@/domain/home/ui/ViewSwitch.vue';
import AppLayout from '@/layouts/AppLayout.vue';

// The design system's links, as category tiles, stay in the app
provideLinkComponent(RouterLink);

const { t } = useI18n();

const {
  options,
  isLoading,
  error,
  state,
  words,
  browsing,
  found,
  draft,
  setQuery,
  toggle,
  chips,
  activeCount,
  removeChip,
  clearAll,
  recents,
  categoryTiles,
  staged,
  stage,
  stagedPick,
  open,
} = useChooseData();

// The view opens to search, as Table on the home promises; the library's
// search bar offers no focus of its own, so its field is reached through it
const searchBar = useTemplateRef<{ $el: HTMLElement }>('searchBar');
onMounted(() =>
  searchBar.value?.$el
    .querySelector<HTMLInputElement>('input[type="search"], input')
    ?.focus()
);
</script>
