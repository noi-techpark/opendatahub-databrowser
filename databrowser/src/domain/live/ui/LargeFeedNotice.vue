<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- What a large feed costs per refresh and how it is refreshed, the one
rule of every live page; the choice is the page's to keep in its URL -->
<template>
  <div
    class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
    data-test="live-large"
  >
    <span>{{ t('live.large.size', { size: t(size.key, size.params) }) }}</span>
    <div
      role="group"
      :aria-label="t('live.large.label')"
      class="flex flex-wrap gap-1"
    >
      <button
        v-for="option in largeFeedChoices"
        :key="option"
        type="button"
        class="min-h-9 rounded-sm border px-2 font-semibold focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
        :class="
          option === choice
            ? 'border-green-500 bg-green-500 text-white'
            : 'border-gray-400 bg-white text-black hover:bg-green-400/10'
        "
        :aria-pressed="option === choice"
        :data-test="`live-large-${option}`"
        @click="emit('choose', option)"
      >
        {{ t(`live.large.choices.${option}`) }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { largeFeedChoices, type LargeFeedChoice } from '../liveFeed';
import { byteSize } from '../liveTime';

const props = defineProps<{ bytes: number; choice: LargeFeedChoice }>();

const emit = defineEmits<{ choose: [LargeFeedChoice] }>();

const { t } = useI18n();

const size = computed(() => byteSize(props.bytes));
</script>
