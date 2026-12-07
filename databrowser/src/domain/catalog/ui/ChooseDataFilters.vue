<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The facets of the choose data view, as discovery's search shows them:
a group per facet, a box per value with the collections it would list. A long
facet shows its first values and the rest on request -->
<template>
  <FilterGroup
    v-for="facet in FACETS"
    :key="facet"
    :title="t(facetSpec(facet).titleKey)"
  >
    <div class="flex flex-col gap-2.5" :data-test="`facet-${facet}`">
      <Checkbox
        v-for="item in shownOf(facet)"
        :key="item.value"
        :model-value="state.facets[facet].includes(item.value)"
        :label="label(facet, item.value)"
        :count="item.count"
        :disabled="
          item.count === 0 && !state.facets[facet].includes(item.value)
        "
        :data-test="`facet-${facet}-${item.value}`"
        @update:model-value="emit('toggle', facet, item.value, $event)"
      />
      <button
        v-if="valuesOf(facet).length > FIRST_VALUES && !open.has(facet)"
        type="button"
        class="self-start text-ui underline"
        @click="open.add(facet)"
      >
        {{ t('catalog.choose.showAll', { count: valuesOf(facet).length }) }}
      </button>
    </div>
  </FilterGroup>
</template>

<script setup lang="ts">
import { Checkbox, FilterGroup } from 'opendatahub-vue-design';
import { computed, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  FACETS,
  facetSpec,
  facetValues,
  type ChooseDataState,
  type Facet,
  type FacetValue,
} from '../chooseData';
import type { CollectionOption } from '../collectionOptions';
import { useFacetLabel } from '../useFacetLabel';

// Values a facet shows before the rest is asked for
const FIRST_VALUES = 8;

const props = defineProps<{
  options: readonly CollectionOption[];
  state: ChooseDataState;
}>();

const emit = defineEmits<{
  toggle: [facet: Facet, value: string, on: boolean];
}>();

const { t } = useI18n();
const label = useFacetLabel();

const open = reactive(new Set<Facet>());

const values = computed(
  () =>
    Object.fromEntries(
      FACETS.map((facet) => [
        facet,
        facetValues(props.options, props.state, facet),
      ])
    ) as Record<Facet, FacetValue[]>
);

const valuesOf = (facet: Facet) => values.value[facet];

// A chosen value stays in sight however far down it is
const shownOf = (facet: Facet) => {
  const all = valuesOf(facet);
  if (open.has(facet) || all.length <= FIRST_VALUES) return all;
  const first = all.slice(0, FIRST_VALUES);
  const chosen = all.filter(
    (item) =>
      props.state.facets[facet].includes(item.value) && !first.includes(item)
  );
  return [...first, ...chosen];
};
</script>
