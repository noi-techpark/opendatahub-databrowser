<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A dataset in the choose data view, in the look of discovery's dataset
card: its category, its title linking to the dataset there, the count line,
then the distributions the databrowser opens as compact rows, the first few
shown and the rest a press away. A press on a row stages it and a second
unstages it; a double press, or Enter on the staged one, opens it. One it
cannot open is named with the reason and a link to the catalog -->
<template>
  <article
    :class="[
      'flex flex-col rounded-control border bg-surface p-5 transition-colors',
      holdsStaged ? 'border-ink' : 'border-line hover:border-line-strong',
    ]"
    :data-test="`choose-dataset-${match.dataset.id}`"
  >
    <Tag v-if="categories" tone="plain" class="self-start">{{
      categories
    }}</Tag>
    <h2 class="mt-2.5 text-title-sm">
      <SmartLink
        class="no-underline hover:underline"
        :href="catalogDatasetUrl(match.dataset.id)"
        >{{ match.dataset.title }}</SmartLink
      >
    </h2>
    <p class="mt-1 text-body-sm text-ink-muted" data-test="choose-card-count">
      <strong class="text-ink">{{
        t('catalog.choose.distributions', openable.length)
      }}</strong>
      <template v-for="nature in natures" :key="nature">
        · {{ nature }}</template
      >
    </p>

    <ul
      :id="listId"
      class="mt-3 flex flex-col gap-0.5 border-t border-line pt-2"
      :aria-label="
        t('catalog.choose.distributionsOf', { dataset: match.dataset.title })
      "
    >
      <li v-for="option in shown" :key="option.id">
        <button
          type="button"
          :aria-pressed="option.id === staged"
          :title="option.title"
          :class="[
            'flex min-h-8 w-full items-center gap-2 rounded-control border px-2 py-1 text-left text-body-sm transition-colors',
            option.id === staged
              ? 'border-ink bg-ink text-primary-on'
              : 'border-transparent text-ink hover:bg-surface-muted',
            focusRing,
          ]"
          :data-test="`choose-distribution-${option.id}`"
          @click="pick(option.id)"
          @dblclick="emit('open', option.id)"
          @keydown.enter.prevent="pick(option.id, true)"
        >
          <NatureDot :nature="option.nature" />
          <HighlightedText
            :text="rowText(option)"
            :words="words"
            :skip="labelWords(option)"
            class="line-clamp-2 min-w-0 flex-1"
          />
          <span
            :class="[
              'shrink-0 text-caption',
              option.id === staged ? 'text-primary-on' : 'text-ink-muted',
            ]"
            ><span class="sr-only">, </span
            ><template v-if="option.deprecated"
              >{{ t('catalog.picker.deprecated') }} · </template
            >{{ label('nature', option.nature) }}</span
          >
          <IconCheck
            v-if="option.id === staged"
            class="size-4 shrink-0"
            aria-hidden="true"
          />
        </button>
      </li>
    </ul>
    <button
      v-if="hiddenCount > 0 || expanded"
      type="button"
      :class="[
        'mt-1 self-start rounded-control px-2 py-1 text-body-sm font-semibold text-ink underline-offset-2 hover:underline',
        focusRing,
      ]"
      :aria-expanded="expanded"
      :aria-controls="listId"
      data-test="choose-card-more"
      @click="expanded = !expanded"
    >
      {{
        expanded
          ? t('catalog.choose.showFewer')
          : t('catalog.choose.showMore', { count: hiddenCount })
      }}
    </button>

    <p
      v-for="option in blocked"
      :key="option.id"
      class="mt-2 text-body-sm text-ink-muted"
      :data-test="`distribution-disabled-${option.id}`"
    >
      {{ option.title }} ·
      {{ t(unavailableMessage(option.unavailable!)) }}
      ·
      <a class="underline" :href="catalogDistributionUrl(option.id)">{{
        t('catalog.picker.openInCatalog')
      }}</a>
    </p>
  </article>
</template>

<script setup lang="ts">
import { focusRing, SmartLink, Tag } from 'opendatahub-vue-design';
import { computed, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import IconCheck from '@/components/svg/IconCheck.vue';
import HighlightedText from '@/components/text/HighlightedText.vue';
import { wordsOf } from '@/components/utils/searchTerm';
import { catalogDatasetUrl, catalogDistributionUrl } from '../catalogApi';
import {
  unavailableMessage,
  type DatasetMatch,
  type DistributionOption,
} from '../datasetOptions';
import { descriptorWords } from '../distributionMatch';
import { useFacetLabel } from '../useFacetLabel';
import NatureDot from './NatureDot.vue';

// Rows a card shows before "+N more": enough to tell its providers apart at a
// glance, few enough that a row of cards stays even
const ROWS_SHOWN = 5;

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
const listId = useId();
const expanded = ref(false);

const openable = computed(() =>
  props.match.distributions.filter(({ unavailable }) => unavailable == null)
);
const blocked = computed(() =>
  props.match.distributions.filter(({ unavailable }) => unavailable != null)
);

const holdsStaged = computed(() =>
  openable.value.some(({ id }) => id === props.staged)
);

// The first rows, and the staged one wherever it stands, so a pick is never
// folded away
const shown = computed(() =>
  expanded.value
    ? openable.value
    : openable.value.filter(
        (option, index) => index < ROWS_SHOWN || option.id === props.staged
      )
);
const hiddenCount = computed(() => openable.value.length - shown.value.length);

const categories = computed(() =>
  props.match.dataset.categories.map((c) => label('category', c)).join(' · ')
);

// The count line names their natures where discovery names their formats
const natures = computed(() => [
  ...new Set(openable.value.map(({ nature }) => label('nature', nature))),
]);

// A row names what tells the distributions of a dataset apart, its nature
// standing apart at its end: their providers, then, where two of one nature
// share them, their format; the title where still two would read the same
const providersOf = (option: DistributionOption) =>
  option.summary.providers.map(({ name }) => name).join(', ');
const rowTexts = computed(() => {
  const texts = new Map<string, string>();
  for (const option of openable.value) {
    const providers = providersOf(option);
    const format = option.summary.standard.name;
    const sameKind = openable.value.filter(
      (other) =>
        other.id !== option.id &&
        other.nature === option.nature &&
        providersOf(other) === providers
    );
    const text =
      providers === '' ||
      sameKind.some((other) => other.summary.standard.name === format)
        ? option.title
        : sameKind.length > 0
          ? `${providers} · ${label('format', format)}`
          : providers;
    texts.set(option.id, text);
  }
  return texts;
});
const rowText = (option: DistributionOption) =>
  rowTexts.value.get(option.id) ?? option.title;

// A search finds no nature or format, so their names in a row stay unmarked
const labelWords = (option: DistributionOption) =>
  new Set([
    ...descriptorWords(option),
    ...wordsOf(
      label('nature', option.nature),
      label('format', option.summary.standard.name)
    ),
  ]);

// A press stages a row or unstages the staged one; Enter on the staged one
// opens it
const pick = (id: string, confirm = false) => {
  if (props.staged === id && confirm) emit('open', id);
  else emit('stage', props.staged === id ? undefined : id);
};
</script>
