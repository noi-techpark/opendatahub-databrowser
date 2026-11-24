<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    class="flex h-full flex-col divide-y overflow-hidden rounded-lg bg-white shadow-lg"
    role="dialog"
    :aria-labelledby="headingId"
    part="panel"
    @keydown.esc.stop="emit('close')"
  >
    <div class="flex justify-between p-4">
      <div class="flex gap-3">
        <template v-if="view.mode === 'feature'">
          <div
            v-if="view.dataset"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold"
            :style="{ backgroundColor: view.dataset.color }"
          >
            {{ view.dataset.letter }}
          </div>
          <h3
            :id="headingId"
            ref="heading"
            tabindex="-1"
            class="mt-0.5 text-xl outline-hidden"
            :lang="view.titleLang"
          >
            {{ view.title }}
          </h3>
        </template>
        <div v-else class="flex flex-col">
          <h3
            :id="headingId"
            ref="heading"
            tabindex="-1"
            class="self-center font-normal outline-hidden"
          >
            {{ view.title }}
          </h3>
          <div class="flex items-center gap-2">
            <a
              v-for="action in view.areaActions"
              :key="action.url"
              :href="action.url"
              target="_blank"
              rel="noopener"
              class="rounded-sm text-green-500 underline"
              @click.prevent="emit('action', action)"
            >
              {{ action.label }}
            </a>
            <InfoPopover
              v-if="view.areaActions.length > 0"
              :title="t('clusterInfoHeader')"
              :close-label="t('close')"
            >
              {{ t('clusterInfoBody') }}
            </InfoPopover>
          </div>
        </div>
      </div>
      <button
        type="button"
        class="flex size-9 shrink-0 items-center justify-center rounded-sm border border-lightgray leading-tight text-green-500 hover:border-green-400 hover:bg-green-400/10 focus-visible:border-green-400 focus-visible:bg-green-400/10 focus-visible:text-green-500 focus-visible:outline-hidden"
        :aria-label="t('close')"
        @click="emit('close')"
      >
        <MapIcon name="close" />
      </button>
    </div>

    <div
      class="flex flex-col justify-between p-4"
      :class="
        view.mode === 'feature'
          ? 'overflow-x-hidden overflow-y-auto'
          : 'h-full overflow-hidden'
      "
    >
      <MarkerDetail
        v-if="view.mode === 'feature'"
        :view="view"
        :language="language"
        @back="emit('back')"
        @action="emit('action', $event)"
      />
      <ClusterDetail
        v-else
        :view="view"
        :language="language"
        @member="emit('member', $event)"
        @zoom="emit('zoom')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue';
import type { DetailAction, DetailView } from '../../lib/detail';
import { translate, type MessageKey } from '../../lib/i18n';
import type { Language } from '../../lib/types';
import MapIcon from '../MapIcon.vue';
import ClusterDetail from './ClusterDetail.vue';
import InfoPopover from './InfoPopover.vue';
import MarkerDetail from './MarkerDetail.vue';

const props = defineProps<{ view: DetailView; language: Language }>();

const emit = defineEmits<{
  close: [];
  back: [];
  zoom: [];
  member: [index: number];
  action: [action: DetailAction];
}>();

const t = (key: MessageKey) => translate(props.language, key);

const headingId = 'odh-map-detail-heading';
const heading = ref<HTMLElement>();

onMounted(() => heading.value?.focus());
watch(
  () => [props.view.mode, props.view.title],
  () => nextTick(() => heading.value?.focus())
);
</script>
