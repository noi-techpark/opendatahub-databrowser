<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <!-- Only changes of state are announced, never the ticking age -->
  <p role="status" class="sr-only" data-test="home-live-announcement">
    {{ announced }}
  </p>
  <div
    v-if="noticeText"
    class="pointer-events-auto flex max-w-full items-center gap-2 rounded-sm bg-hint-warning-secondary px-3 py-1.5 text-sm text-hint-warning"
    data-test="home-live-notice"
  >
    {{ noticeText }}
    <button
      type="button"
      class="min-h-9 shrink-0 rounded-sm px-2 font-semibold underline"
      @click="emit('dismiss')"
    >
      {{ t('home.live.dismiss') }}
    </button>
  </div>
  <div
    class="pointer-events-auto flex max-w-full items-center gap-3 rounded-sm border border-gray-300 bg-white px-3 py-1.5 text-sm text-black"
    data-test="home-live-status"
  >
    <span class="min-w-0">
      <span class="font-semibold">{{ title }}</span>
      · {{ message }}
    </span>
    <button
      type="button"
      class="min-h-9 shrink-0 rounded-sm px-2 font-semibold text-green-500 hover:bg-green-400/10"
      data-test="home-live-pause"
      @click="paused = !paused"
    >
      {{ paused ? t('home.live.resume') : t('home.live.pause') }}
    </button>
    <button
      v-if="large && choice === 'manual'"
      type="button"
      class="min-h-9 shrink-0 rounded-sm px-2 font-semibold text-green-500 hover:bg-green-400/10"
      data-test="home-live-refresh"
      @click="emit('refresh')"
    >
      {{ t('live.bar.readNow') }}
    </button>
  </div>
  <LargeFeedNotice
    v-if="large"
    class="pointer-events-auto max-w-full rounded-sm border border-gray-300 bg-white px-3 py-1.5"
    :bytes="large.bytes"
    :choice="choice"
    @choose="emit('choose', $event)"
  />
</template>

<script setup lang="ts">
import { useIntervalFn, useNow } from '@vueuse/core';
import { computed, nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { LargeFeedChoice } from '../../live/liveFeed';
import type { LiveSize, LiveStatus } from '../../live/livePoller';
import LargeFeedNotice from '../../live/ui/LargeFeedNotice.vue';
import type { LiveNotice } from '../useHome';

const props = withDefaults(
  defineProps<{
    title: string;
    status?: LiveStatus;
    updatedAt?: number;
    /** Why a feed asked for is not shown; `replaced` holds its title. */
    notice?: LiveNotice;
    size?: LiveSize;
    choice: LargeFeedChoice;
  }>(),
  {
    status: undefined,
    updatedAt: undefined,
    notice: undefined,
    size: undefined,
  }
);

const emit = defineEmits<{
  dismiss: [];
  refresh: [];
  choose: [LargeFeedChoice];
}>();

const paused = defineModel<boolean>('paused', { required: true });

const { t } = useI18n();

// The default scheduler ticks every frame; the age is shown in seconds
const now = useNow({ scheduler: (tick) => useIntervalFn(tick, 1000) });

const age = computed(() =>
  props.updatedAt == null
    ? undefined
    : t('home.live.age', {
        seconds: Math.max(
          0,
          Math.round((now.value.getTime() - props.updatedAt) / 1000)
        ),
      })
);

const large = computed(() => (props.size?.large ? props.size : undefined));

const failure = computed(() => {
  const status = props.status;
  return status?.state === 'error'
    ? t(`live.error.${status.error.reason}`, {
        status: status.error.status ?? '',
      })
    : undefined;
});

const state = computed(() => {
  const status = props.status;
  if (paused.value) return t('home.live.paused');
  if (failure.value) return failure.value;
  if (!status || status.state === 'loading') return t('home.live.loading');
  return status.state === 'ok'
    ? t('home.live.vehicles', status.count)
    : t('home.live.empty');
});

const message = computed(() =>
  age.value
    ? t('home.live.withAge', { state: state.value, age: age.value })
    : state.value
);

const noticeText = computed(() => {
  const notice = props.notice;
  if (!notice) return undefined;
  return 'replaced' in notice
    ? t('home.live.replaced', {
        previous: notice.replaced,
        current: props.title,
      })
    : t('home.live.refused', { current: props.title });
});

// A poll flips the status to loading and back; only what a person would act
// on is announced
const announcement = computed(() => {
  if (noticeText.value) return noticeText.value;
  if (paused.value) return t('home.live.pausedOf', { title: props.title });
  if (failure.value) return failure.value;
  return props.status?.state === 'empty'
    ? t('home.live.empty')
    : t('home.live.on', { title: props.title });
});

// A live region that comes with its text is not read out: it is mounted
// empty, and the first state follows
const ready = ref(false);

onMounted(() => nextTick(() => (ready.value = true)));

const announced = computed(() => (ready.value ? announcement.value : ''));
</script>
