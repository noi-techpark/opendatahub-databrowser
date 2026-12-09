<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A detail configuration built in code, not authored, through the content
detail: the rail of categories on the left, the category in the hash -->
<template>
  <div
    class="flex md:scroll-panel"
    data-test="detail-panel"
    data-tour="detail-panel"
  >
    <MainAndSubCategories
      :data="data"
      :categories="categories"
      :sub-categories="subCategories"
      :current-category="currentCategory"
      :slug="slug"
      :show-edit-hint="false"
      :editable="false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, toRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import type { DetailViewConfigWithType } from '../../view/types';
import { computeSingleRecordCategories } from './load/singleRecordCategories';
import { computeSingleRecordCurrentCategory } from './load/singleRecordCurrentCategories';
import {
  dropRouteHash,
  useComputeSingleRecordSlugWithRouter,
} from './load/singleRecordSlug';
import { computeSingleRecordSubcategories } from './load/singleRecordSubcategories';
import MainAndSubCategories from './MainAndSubCategories.vue';

const props = defineProps<{
  view: DetailViewConfigWithType;
  // The values the properties of the view map into
  data: unknown;
  loading?: boolean;
}>();

const emit = defineEmits<{
  // The category the hash names, or the first one
  'update:slug': [slug: string];
}>();

const router = useRouter();
const { slug, isSlugValid } = useComputeSingleRecordSlugWithRouter(
  toRef(props, 'view')
);
watch(slug, (current) => emit('update:slug', current), { immediate: true });

// The view is whole from the start, so a hash left from another view goes now
if (router.currentRoute.value.hash !== '' && !isSlugValid.value) {
  dropRouteHash(router);
}
const categories = computed(() =>
  computeSingleRecordCategories(props.view, false)
);
const currentCategory = computed(() =>
  computeSingleRecordCurrentCategory(categories.value, slug.value)
);
const subCategories = computed(() =>
  computeSingleRecordSubcategories(
    props.loading ?? false,
    currentCategory.value
  )
);
</script>
