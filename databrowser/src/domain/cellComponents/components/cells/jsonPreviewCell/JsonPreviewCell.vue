<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div v-if="isObject" class="h-6">
    <div
      ref="previewTrigger"
      class="absolute inset-0 bg-white text-xs"
      @mouseenter="openPreview"
      @mouseleave="scheduleClosePreview"
    >
      <div
        ref="previewBody"
        class="absolute inset-x-0 top-0 bottom-1 overflow-hidden px-2.5 py-1 pr-8 font-mono text-[11px] leading-4"
      >
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div
          v-for="(line, index) in visibleLines"
          :key="index"
          class="truncate whitespace-pre"
          v-html="line"
        ></div>
      </div>
      <div
        v-if="isCutOff"
        class="pointer-events-none absolute inset-x-0 bottom-1 h-4 bg-linear-to-t from-white/60 to-transparent"
      ></div>
      <button
        type="button"
        class="absolute top-1 right-1 rounded-sm border border-lightgray bg-white p-[3px] shadow-sm transition-transform hover:scale-110 hover:border-green-400"
        :title="t('components.jsonViewer.openFullscreen')"
        @click.stop="openFullscreen"
        @dblclick.stop
      >
        <IconExpand class="size-3 text-green-400" />
      </button>
    </div>

    <Teleport v-if="isPreviewOpen" to="body">
      <div
        ref="previewPopup"
        class="absolute top-0 left-0 z-50"
        @mouseenter="cancelClosePreview"
        @mouseleave="scheduleClosePreview"
      >
        <JsonPreviewPopup :data="data" @expand="openFullscreen" />
      </div>
    </Teleport>

    <DialogFullScreen
      v-if="isFullscreenOpen"
      :is-open="isFullscreenOpen"
      inset
      @close="isFullscreenOpen = false"
    >
      <div class="flex items-center gap-2 border-b border-gray-300 p-2">
        <JsonViewerToolbar
          :data="data"
          @expand-all="viewer?.unfoldAll()"
          @collapse-all="viewer?.foldAll()"
        />
        <ButtonCustom
          variant="ghost"
          size="xs"
          class="ml-auto flex size-11 items-center justify-center"
          :title="t('components.jsonViewer.close')"
          @click="isFullscreenOpen = false"
        >
          <IconClose class="text-green-400" />
        </ButtonCustom>
      </div>
      <div class="min-h-0 flex-1 p-2">
        <JsonMonacoViewer ref="viewer" :data="data" height="fill" />
      </div>
    </DialogFullScreen>
  </div>
  <div v-else-if="isEmpty" class="font-mono text-xs text-gray-400">{ }</div>
  <span v-else class="font-mono text-xs">{{ plainText }}</span>
</template>

<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  onBeforeUnmount,
  ref,
  watchEffect,
} from 'vue';
import { useResizeObserver } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '../../../../../components/button/ButtonCustom.vue';
import DialogFullScreen from '../../../../../components/dialog/DialogFullScreen.vue';
import IconClose from '../../../../../components/svg/IconClose.vue';
import IconExpand from '../../../../../components/svg/IconExpand.vue';
import { useFloatingUi } from '../../../../../components/utils/useFloatingUi';
import JsonViewerToolbar from '../jsonViewerCell/JsonViewerToolbar.vue';
import JsonPreviewPopup from './JsonPreviewPopup.vue';
import { colorizeJson } from './useJsonColorize';

const JsonMonacoViewer = defineAsyncComponent(
  () => import('../jsonViewerCell/JsonMonacoViewer.vue')
);

const props = defineProps<{ data?: unknown }>();

const { t } = useI18n();

const isFullscreenOpen = ref(false);

const viewer = ref<{ foldAll: () => void; unfoldAll: () => void }>();

const isObject = computed(
  () =>
    props.data != null &&
    typeof props.data === 'object' &&
    Object.keys(props.data).length > 0
);

const isEmpty = computed(
  () =>
    props.data == null ||
    (typeof props.data === 'object' && Object.keys(props.data).length === 0)
);

const PREVIEW_MAX_LINES = 40;
const SINGLE_LINE_MAX_CHARS = 200;
const LINE_HEIGHT_PX = 16;

const previewLines = ref<string[]>([]);
const singleLine = ref('');

watchEffect(async () => {
  if (!isObject.value) {
    return;
  }
  const lines = JSON.stringify(props.data, null, 2)
    .split('\n')
    .slice(0, PREVIEW_MAX_LINES + 1);
  const compact = JSON.stringify(props.data).slice(0, SINGLE_LINE_MAX_CHARS);
  [previewLines.value, [singleLine.value]] = await Promise.all([
    colorizeJson(lines.join('\n')),
    colorizeJson(compact),
  ]);
});

const previewBody = ref<HTMLElement>();
const bodyHeight = ref(0);
useResizeObserver(previewBody, ([entry]) => {
  bodyHeight.value = entry.contentRect.height;
});

const fitLines = computed(() => Math.floor(bodyHeight.value / LINE_HEIGHT_PX));

const visibleLines = computed(() =>
  fitLines.value <= 1 ? [singleLine.value] : previewLines.value
);

const isCutOff = computed(
  () => fitLines.value > 1 && previewLines.value.length > fitLines.value
);

const plainText = computed(() =>
  typeof props.data === 'string' ? props.data : JSON.stringify(props.data)
);

const PREVIEW_OPEN_DELAY_MS = 300;
const PREVIEW_CLOSE_DELAY_MS = 150;

const isPreviewOpen = ref(false);
let openTimer: ReturnType<typeof setTimeout> | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

const [previewTrigger, previewPopup] = useFloatingUi({
  placement: 'right-start',
  offset: 8,
  maxWidth: 640,
});

const scrollListenerOptions = { capture: true, passive: true };

const onScroll = (event: Event) => {
  if (!previewPopup.value?.contains(event.target as Node)) {
    closePreview();
  }
};

const openPreview = () => {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  openTimer = setTimeout(() => {
    isPreviewOpen.value = true;
    window.addEventListener('scroll', onScroll, scrollListenerOptions);
  }, PREVIEW_OPEN_DELAY_MS);
};

const scheduleClosePreview = () => {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  closeTimer = setTimeout(closePreview, PREVIEW_CLOSE_DELAY_MS);
};

const openFullscreen = () => {
  closePreview();
  isFullscreenOpen.value = true;
};

const cancelClosePreview = () => clearTimeout(closeTimer);

const closePreview = () => {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  isPreviewOpen.value = false;
  window.removeEventListener('scroll', onScroll, scrollListenerOptions);
};

onBeforeUnmount(closePreview);
</script>
