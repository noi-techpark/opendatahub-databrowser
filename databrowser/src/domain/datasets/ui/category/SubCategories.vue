<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div>
    <h2 v-if="category != null" class="mb-5 hidden text-xl font-bold md:block">
      {{ category.name }}
    </h2>
    <div
      v-for="(subcategory, subcategoryIndex) in subCategoriesWithValues"
      :key="toKey(subcategory.name, subcategoryIndex)"
      class="mb-4"
    >
      <h3 class="font-bold">{{ subcategory.name }}</h3>
      <ContentDivider class="my-1" />
      <div class="flex flex-col text-gray-500">
        <SubCategoryItem
          v-for="(property, propertyIndex) in subcategory.properties"
          :key="toKey(property.title, propertyIndex)"
          :title="property.title"
          :tooltip="property.tooltip"
          :required="property.required"
          :deprecation-info="property.deprecationInfo"
          :reference-info="getReferenceInfo(property, property.referenceInfo)"
          :errors="property.errors"
          :has-empty-value="property.empty"
          :data-test="`subcategory-item-${titleToDataTest(property.title)}`"
        >
          <ComponentRenderer
            :tag-name="property.component"
            :attributes="property.value"
            :object-mapping="property.objectMapping"
            :array-mapping="property.arrayMapping"
            :class="property.class"
            :editable="editable"
          />
        </SubCategoryItem>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ComponentRenderer from '../../../../components/componentRenderer/ComponentRenderer.vue';
import ContentDivider from '../../../../components/content/ContentDivider.vue';
import SubCategoryItem from './SubCategoryItem.vue';
import { Category, SubCategory } from './types';
import { PropertyConfigWithValue } from './types';
import { usePropertyComputation } from './usePropertyComputation';
import { ReferenceInfo } from '../../config/types';
import { storeToRefs } from 'pinia';
import { useDatasetBaseInfoStore } from '../../config/store/datasetBaseInfoStore';
import { useToolBoxStore } from '../toolBox/toolBoxStore';

// The route of a catalog distribution holds neither domain nor path
const { datasetDomain, datasetPath } = storeToRefs(useDatasetBaseInfoStore());

const toolboxStore = useToolBoxStore();

const props = defineProps<{
  data: unknown;
  subCategories: SubCategory[];
  category?: Category;
  editable?: boolean;
}>();

const { computeProperties } = usePropertyComputation();

const subCategoriesWithValues = computed(() =>
  props.subCategories.map((subCategory) => ({
    name: subCategory.name,
    properties: computeProperties(
      props.data,
      subCategory.properties,
      toolboxStore.settings.showAll,
      props.editable ?? false,
      toolboxStore.settings.showDeprecated,
      toolboxStore.settings.showReferences
    ),
  }))
);

const toKey = (str: string | undefined, index: number) => `${str}_${index}`;

const titleToDataTest = (title: string) => {
  return title.toLowerCase().replaceAll(' ', '-');
};

const getReferenceInfo = (
  property: PropertyConfigWithValue,
  referenceInfo?: ReferenceInfo
) => {
  if (!referenceInfo) return;
  if (!referenceInfo.origin) return referenceInfo;

  const basePath = `${window.location.origin}/dataset/detail/${datasetDomain.value}/${datasetPath.value?.[0]}/${referenceInfo.origin}`;

  if (property.arrayMapping && Object.keys(property.arrayMapping).length > 0) {
    const propertyData =
      property.value[property.arrayMapping.targetPropertyName];
    return propertyData && Array.isArray(propertyData) && propertyData.length
      ? {
          ...referenceInfo,
          referenceDetailViewUrls: [
            ...propertyData.map((item) => ({
              url: `${basePath}/${item}`,
              reference: item,
            })),
          ],
        }
      : referenceInfo;
  }

  const propertyValue = Object.values(property.value)?.[0];

  return propertyValue
    ? {
        ...referenceInfo,
        referenceDetailViewUrls: [{ url: `${basePath}/${propertyValue}` }],
      }
    : referenceInfo;
};
</script>
