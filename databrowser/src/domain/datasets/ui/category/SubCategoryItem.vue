<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    class="relative pb-2 wrap-anywhere"
    :class="{
      'has-error': hasError,
      'my-1 rounded-lg border p-2': hasDeprecationInfo || referenceInfo != null,
      'border-deprecated': hasDeprecationInfo,
      'border-reference': referenceInfo != null,
    }"
  >
    <div
      v-if="hasTitleOrTooltip"
      class="relative flex items-center justify-between py-1"
    >
      <div
        class="font-semibold"
        :class="[{ 'text-hint-error': hasEmptyValue }]"
      >
        {{ title }}
        <span v-if="required">*</span>
      </div>
      <div
        v-if="tooltip != null"
        class="size-4 text-green-400"
        :title="tooltip"
      >
        <IconInfo />
      </div>
    </div>
    <span v-if="hasEmptyValue" class="text-hint-error">/</span>
    <slot v-else></slot>
    <ul v-if="hasError" class="mt-1 text-error">
      <li v-for="(err, index) in errors" :key="index">
        {{ err }}
      </li>
    </ul>

    <div
      v-if="hasDeprecationInfo || !!referenceInfo"
      class="mt-2 flex flex-col gap-2"
    >
      <div
        v-for="(item, i) in availableInfo"
        :key="i"
        class="flex flex-wrap items-center justify-between gap-3 rounded-sm px-2 py-3 text-sm"
        :class="{
          'bg-deprecated/10 text-deprecated': item.type === 'deprecation',
          'bg-reference/10 text-reference': item.type === 'reference',
        }"
      >
        <div v-if="item.type === 'reference' && referenceInfo">
          <p class="mb-3 text-black">
            <template v-if="internalReference">
              {{ t('datasets.detailView.thisIsAReference') }}
              <RouterLink :to="internalReference" class="text-hint-info">
                {{ referenceInfo.label || internalReference }}
              </RouterLink>
            </template>
            <template v-else>
              {{ item.description }}

              <a :href="referenceInfo!.url" class="text-hint-info">
                {{ referenceInfo!.url }}
              </a>
            </template>
          </p>

          <p
            v-for="refDetail in referenceInfo.referenceDetailViewUrls"
            :key="refDetail.url"
          >
            <RouterLink
              v-if="internalReference && internalRoute(refDetail.url)"
              :to="internalRoute(refDetail.url)!"
              class="text-hint-info uppercase underline"
            >
              {{ t('datasets.navigation.detailView') }}
              <span v-if="refDetail.reference"
                >({{ refDetail.reference }})</span
              >
            </RouterLink>
            <span
              v-else
              class="cursor-pointer text-hint-info uppercase underline"
              @click="
                onGoToReference(
                  refDetail.url,
                  referenceInfo.origin,
                  refDetail.reference
                )
              "
            >
              {{ t('datasets.navigation.detailView') }}
              <span v-if="refDetail.reference"
                >({{ refDetail.reference }})</span
              >
            </span>
          </p>
        </div>
        <p v-else>{{ item.description }}</p>
        <TagCustom
          :type="item.type === 'reference' ? 'reference' : 'purple'"
          :text="item.type === 'reference' ? 'Reference' : 'Deprecated'"
          has-dot
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ComputedRef } from 'vue';
import IconInfo from '../../../../components/svg/IconInfo.vue';
import TagCustom from '../../../../components/tag/TagCustom.vue';

import { DeprecationInfo, ReferenceInfo } from '../../config/types';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useGoToReferenceAttributeDialogStore } from '../common/dialogs/goToReferenceAttributeDialog/goToReferenceAttributeDialogStore';

const { t } = useI18n();
const router = useRouter();

const goToReferenceAttributeDialogStore =
  useGoToReferenceAttributeDialogStore();

enum AvailableInfoType {
  reference = 'reference',
  deprecation = 'deprecation',
}

const props = defineProps<{
  title?: string;
  tooltip?: string;
  required?: boolean;
  deprecationInfo?: DeprecationInfo[];
  errors?: string[];
  hasEmptyValue?: boolean;
  referenceInfo?: ReferenceInfo;
}>();

const internalRoute = (url?: string) => {
  if (!url) return undefined;
  try {
    const target = new URL(url, window.location.href);
    if (target.origin !== window.location.origin) return undefined;
    const location = `${target.pathname}${target.search}${target.hash}`;
    const resolved = router.resolve(location);
    return resolved.matched.length > 0 &&
      !resolved.matched.some(
        (record) => record.meta.catchAll || record.meta.leavesApp
      )
      ? location
      : undefined;
  } catch {
    return undefined;
  }
};

const internalReference = computed(() =>
  internalRoute(props.referenceInfo?.url)
);

const hasTitleOrTooltip = computed(
  () => (props.title != null && props.title.length > 0) || props.tooltip != null
);

const hasError = computed(
  () => props.errors != null && props.errors.length > 0
);

const hasDeprecationInfo = computed(
  () => props.deprecationInfo != null && props.deprecationInfo.length > 0
);

const availableDeprecationInfo = computed(() => {
  return props.deprecationInfo
    ? props.deprecationInfo.map((item) => item.deprecations).flat() || []
    : [];
});

const availableInfo: ComputedRef<
  {
    type: AvailableInfoType;
    description: string;
    pathToDeprecation?: string;
  }[]
> = computed(() => {
  const referenceInfo = props.referenceInfo
    ? [
        {
          type: AvailableInfoType.reference,
          description: t('datasets.detailView.thisIsAReferenceOfDataset'),
        },
      ]
    : [];

  return [
    ...availableDeprecationInfo.value.map((item) => ({
      ...item,
      description: item.description || 'This field is deprecated',
      type: AvailableInfoType.deprecation,
    })),
    ...referenceInfo,
  ];
});

const onGoToReference = (
  url: string,
  origin: string,
  referenceName?: string
) => {
  goToReferenceAttributeDialogStore.referenceUrl = url;
  goToReferenceAttributeDialogStore.attributeName = `${origin}${
    referenceName ? ' (' + referenceName + ')' : ''
  }`;
  goToReferenceAttributeDialogStore.show();
};
</script>
