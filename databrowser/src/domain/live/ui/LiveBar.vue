<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The sub-bar of a live distribution, in the place of the series page's
Chart/JSON bar: the views of the one feed on the left, its read state, pause
and read now on the right, and below them the choice a large feed asks for. On
a phone the state is a row of its own at reading size: it is the page's most
important fact -->
<template>
  <ContentDivider />
  <nav class="bg-gray-50 text-sm" data-test="live-bar">
    <ContentAlignmentX
      class="flex flex-wrap items-center gap-x-2 gap-y-1 py-1 md:flex-nowrap"
    >
      <div class="flex min-w-0 items-center overflow-x-auto whitespace-nowrap">
        <slot name="start" />
        <TabLink
          v-for="tab in tabs"
          :key="tab.id"
          :label="tab.label"
          :to="tab.to"
          :active="tab.id === active"
          :data-test="`live-tab-${tab.id}`"
        />
      </div>
      <slot name="mode" />
      <div
        class="flex w-full min-w-0 items-center gap-2 pb-1 text-sm font-medium text-gray-950 md:ml-auto md:w-auto md:pb-0 md:text-xs md:font-normal md:text-gray-700"
        data-test="live-status"
      >
        <span
          class="size-2.5 shrink-0 rounded-full md:size-2"
          :class="dotClass"
          aria-hidden="true"
        />
        <span class="min-w-0 flex-1 md:flex-none md:truncate">{{
          statusText
        }}</span>
        <ButtonCustom
          v-if="polled"
          :variant="Variant.ghost"
          :size="Size.xs"
          class="flex h-8 shrink-0 items-center bg-white px-3 py-1 md:h-6 md:px-2"
          :aria-pressed="paused"
          data-test="live-pause"
          @click="emit('pause', !paused)"
        >
          {{ paused ? t('live.bar.resume') : t('live.bar.pause') }}
        </ButtonCustom>
        <ButtonCustom
          v-if="polled || choice !== 'once'"
          :variant="Variant.ghost"
          :size="Size.xs"
          class="flex h-8 shrink-0 items-center bg-white px-3 py-1 md:h-6 md:px-2"
          :disabled="paused"
          data-test="live-refresh"
          @click="emit('refresh')"
        >
          {{ t('live.bar.readNow') }}
        </ButtonCustom>
      </div>
    </ContentAlignmentX>
    <ContentAlignmentX v-if="size?.large" class="pb-2">
      <LargeFeedNotice
        :bytes="size.bytes"
        :choice="choice"
        @choose="emit('choose', $event)"
      />
    </ContentAlignmentX>
    <!-- Only changes of state are announced, never the ticking age -->
    <p role="status" class="sr-only">{{ announced }}</p>
  </nav>
  <ContentDivider />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { RouteLocationRaw } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import ContentDivider from '@/components/content/ContentDivider.vue';
import TabLink from '@/components/tab/TabLink.vue';
import type { LargeFeedChoice } from '../liveFeed';
import type { LiveSize, LiveStatus } from '../livePoller';
import { useLiveClock } from '../liveClock';
import { age } from '../liveTime';
import LargeFeedNotice from './LargeFeedNotice.vue';

const props = withDefaults(
  defineProps<{
    tabs: { id: string; label: string; to: RouteLocationRaw }[];
    active: string;
    status: LiveStatus;
    // A read in progress after an earlier one
    reading: boolean;
    updatedAt?: number;
    nextAt?: number;
    size?: LiveSize;
    choice: LargeFeedChoice;
    paused: boolean;
    // What the last read held, such as "70 vehicles"
    summary?: string;
  }>(),
  {
    updatedAt: undefined,
    nextAt: undefined,
    size: undefined,
    summary: undefined,
  }
);

const emit = defineEmits<{
  pause: [boolean];
  refresh: [];
  choose: [LargeFeedChoice];
}>();

const { t } = useI18n();

const now = useLiveClock();

const polled = computed(() => !props.size?.large || props.choice === 'live');

const seconds = (ms: number) => Math.max(0, Math.round(ms / 1000));

const read = computed(() => {
  if (props.updatedAt == null) return undefined;
  const { key, params } = age(seconds(now.value.getTime() - props.updatedAt));
  return t('live.bar.read', { age: t(key, params) });
});

const failed = computed(() => props.status.state === 'error');

const plan = computed(() => {
  if (props.nextAt != null)
    return t(failed.value ? 'live.bar.retry' : 'live.bar.next', {
      seconds: seconds(props.nextAt - now.value.getTime()),
    });
  return polled.value ? undefined : t(`live.bar.${props.choice}`);
});

const statusText = computed(() => {
  if (props.paused)
    return [t('live.bar.paused'), read.value].filter(Boolean).join(' · ');
  if (props.status.state === 'loading') return t('live.bar.reading');
  return [
    failed.value ? t('live.bar.failed') : props.summary,
    read.value,
    props.reading ? t('live.bar.reading') : plan.value,
  ]
    .filter(Boolean)
    .join(' · ');
});

// A read flips the state to loading and back; only what a person would act
// on is announced
const announced = computed(() => {
  if (props.paused) return t('live.bar.paused');
  return failed.value ? t('live.bar.failed') : '';
});

const dotClass = computed(() => {
  if (props.paused || !polled.value) return 'bg-gray-600';
  if (failed.value) return 'bg-hint-error';
  return props.status.state === 'loading' || props.reading
    ? 'animate-pulse bg-gray-600'
    : 'bg-green-500';
});
</script>
