<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A dataset in the choose data view: discovery's dataset card, its title
linking to the dataset there, with the distributions the databrowser opens
as chips in its footer. A press on a chip stages it and a second unstages
it; a double press, or Enter on the staged one, opens it. One it cannot open
is named with the reason and a link to the catalog -->
<template>
  <DatasetCard
    :title="match.dataset.title"
    :href="catalogDatasetUrl(match.dataset.id)"
    :category="categories"
    :distribution-count="openable.length"
    :distributions-label="(n: number) => t('catalog.choose.distributions', n)"
    :distribution-types="natures"
    :heading-level="2"
    :previewable="false"
    :bookmarkable="false"
    :data-test="`choose-dataset-${match.dataset.id}`"
  >
    <div class="relative z-10 flex flex-col gap-2 pt-1">
      <ul
        class="flex flex-wrap gap-1.5"
        :aria-label="
          t('catalog.choose.distributionsOf', { dataset: match.dataset.title })
        "
      >
        <li v-for="option in openable" :key="option.id" class="max-w-full">
          <ChoiceChip
            class="max-w-full"
            :selected="option.id === staged"
            :title="option.title"
            :data-test="`choose-distribution-${option.id}`"
            @update:selected="pick(option.id)"
            @dblclick="emit('open', option.id)"
            @keydown.enter.prevent="pick(option.id, true)"
          >
            <NatureDot :nature="option.nature" class="mr-1.5" />
            <HighlightedText
              :text="chipText(option)"
              :words="words"
              class="min-w-0 truncate"
            />
            <span v-if="option.deprecated" class="ml-1.5 text-caption"
              >({{ t('catalog.picker.deprecated') }})</span
            >
          </ChoiceChip>
        </li>
      </ul>
      <p
        v-for="option in blocked"
        :key="option.id"
        class="text-body-sm text-ink-muted"
        :data-test="`distribution-disabled-${option.id}`"
      >
        {{ option.title }} ·
        {{ t(unavailableMessage(option.unavailable!)) }}
        ·
        <a class="underline" :href="catalogDistributionUrl(option.id)">{{
          t('catalog.picker.openInCatalog')
        }}</a>
      </p>
    </div>
  </DatasetCard>
</template>

<script setup lang="ts">
import { ChoiceChip, DatasetCard } from 'opendatahub-vue-design';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import HighlightedText from '@/components/text/HighlightedText.vue';
import { catalogDatasetUrl, catalogDistributionUrl } from '../catalogApi';
import {
  unavailableMessage,
  type DatasetMatch,
  type DistributionOption,
} from '../datasetOptions';
import { useFacetLabel } from '../useFacetLabel';
import NatureDot from './NatureDot.vue';

const props = defineProps<{
  match: DatasetMatch;
  words: readonly string[];
  // The distribution staged in the view, of any dataset
  staged?: string;
}>();

const emit = defineEmits<{
  stage: [id: string | undefined];
  open: [id: string];
}>();

const { t } = useI18n();
const label = useFacetLabel();

const openable = computed(() =>
  props.match.distributions.filter(({ unavailable }) => unavailable == null)
);
const blocked = computed(() =>
  props.match.distributions.filter(({ unavailable }) => unavailable != null)
);

const categories = computed(() =>
  props.match.dataset.categories.map((c) => label('category', c)).join(' · ')
);

// The card's distribution line names their natures where discovery names
// their formats
const natures = computed(() => [
  ...new Set(openable.value.map(({ nature }) => label('nature', nature))),
]);

// A chip names what tells the distributions of a dataset apart: their
// providers, then, where two share them, their nature, then their format;
// the title where still two would read the same
const chipTexts = computed(() => {
  const parts = (option: DistributionOption) => [
    option.summary.providers.map(({ name }) => name).join(', '),
    label('nature', option.nature),
    label('format', option.summary.standard.name),
  ];
  const texts = new Map<string, string>();
  for (const option of openable.value) {
    const own = parts(option);
    const others = openable.value.filter((o) => o.id !== option.id).map(parts);
    let depth = 1;
    while (
      depth < own.length &&
      others.some(
        (p) => p.slice(0, depth).join() === own.slice(0, depth).join()
      )
    ) {
      depth += 1;
    }
    const text = own.slice(0, depth).filter(Boolean).join(' · ');
    const clash = others.some((p) => p.join() === own.join());
    texts.set(option.id, text === '' || clash ? option.title : text);
  }
  return texts;
});
const chipText = (option: DistributionOption) =>
  chipTexts.value.get(option.id) ?? option.title;

// A press stages a chip or unstages the staged one; Enter on the staged
// one opens it
const pick = (id: string, confirm = false) => {
  if (props.staged === id && confirm) emit('open', id);
  else emit('stage', props.staged === id ? undefined : id);
};
</script>
