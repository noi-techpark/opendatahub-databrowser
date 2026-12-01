<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A dataset in the choose data view, in the look of discovery's dataset
card, with its distributions as chips: a press stages one, a second press
or Enter on a staged one opens it. One the databrowser cannot open is
listed dimmed, with the catalog -->
<template>
  <article
    class="flex h-full flex-col gap-2.5 rounded-control border border-line bg-surface p-5 transition-colors hover:border-line-strong"
    :data-test="`choose-dataset-${match.dataset.id}`"
  >
    <div v-if="categories" class="flex">
      <Tag tone="plain">{{ categories }}</Tag>
    </div>
    <h2 class="text-title-sm">
      <HighlightedText :text="match.dataset.title" :words="words" />
    </h2>
    <p class="text-body-sm text-ink-muted">{{ summary }}</p>
    <ul
      class="flex flex-wrap gap-1.5"
      :aria-label="
        t('catalog.choose.distributionsOf', { dataset: match.dataset.title })
      "
    >
      <li v-for="option in openable" :key="option.id">
        <ChoiceChip
          :selected="option.id === staged"
          :title="option.title"
          :data-test="`choose-distribution-${option.id}`"
          @update:selected="pick(option.id)"
          @dblclick="emit('open', option.id)"
          @keydown.enter.prevent="pick(option.id, true)"
        >
          <span
            class="mr-1.5 inline-block size-2 shrink-0"
            :class="
              option.nature === 'realtime'
                ? 'rounded-full bg-green-500'
                : 'bg-gray-400'
            "
            aria-hidden="true"
          ></span>
          <HighlightedText :text="chipText(option)" :words="words" />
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
      {{
        option.unavailable === 'unsupported-nature' ||
        option.unavailable === 'unsupported-format'
          ? t('catalog.picker.notSupportedYet')
          : t('catalog.picker.noView')
      }}
      ·
      <a class="underline" :href="catalogDistributionUrl(option.id)">{{
        t('catalog.picker.openInCatalog')
      }}</a>
    </p>
  </article>
</template>

<script setup lang="ts">
import { ChoiceChip, Tag } from 'opendatahub-vue-design';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import HighlightedText from '@/components/text/HighlightedText.vue';
import { catalogDistributionUrl } from '../catalogApi';
import type { DatasetMatch, DistributionOption } from '../datasetOptions';
import { useFacetLabel } from './useFacetLabel';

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

// What the distributions are, as discovery's card says it of a dataset
const summary = computed(() => {
  const natures = [
    ...new Set(openable.value.map(({ nature }) => label('nature', nature))),
  ];
  return [
    t('catalog.choose.distributions', openable.value.length),
    ...natures,
  ].join(' · ');
});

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

// A press stages; pressing the staged one again, or Enter on it, opens it
const pick = (id: string, confirm = false) => {
  if (props.staged === id && confirm) emit('open', id);
  else emit('stage', props.staged === id ? undefined : id);
};
</script>
