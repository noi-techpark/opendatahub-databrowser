<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One alert of the feed: its facts, every translation side by side and
the ids it affects -->
<template>
  <ContentAlignmentX class="flex flex-col gap-3 py-4">
    <div class="flex flex-wrap items-center gap-2">
      <h2 class="text-lg font-semibold">
        {{ humanize(alert.effect) ?? '–' }}
      </h2>
      <TagCustom
        :text="
          alertActive
            ? t('viewers.realtime.period.active')
            : t('viewers.realtime.period.inactive')
        "
        :type="alertActive ? 'green' : 'white'"
        size="xs"
        has-dot
      />
    </div>
    <FactList :facts="alertFacts" />
    <h3 class="font-semibold">{{ t('viewers.realtime.record.texts') }}</h3>
    <div class="grid gap-3 md:grid-cols-2">
      <article
        v-for="language in alertLanguages"
        :key="language"
        class="rounded-sm border border-gray-300 bg-white p-3 text-sm"
        :lang="language || undefined"
      >
        <p class="mb-1 font-mono text-xs text-gray-700">
          {{ language || t('viewers.realtime.record.noLanguage') }}
        </p>
        <p class="font-semibold">{{ alert.header[language] ?? '–' }}</p>
        <p v-if="alert.description[language]" class="mt-1 whitespace-pre-line">
          {{ alert.description[language] }}
        </p>
      </article>
    </div>
    <h3 class="font-semibold">{{ t('viewers.realtime.record.affected') }}</h3>
    <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
      <template v-for="group in affected" :key="group.label">
        <dt class="text-gray-700">{{ group.label }}</dt>
        <dd class="flex flex-wrap gap-1">
          <code
            v-for="id in group.ids"
            :key="id"
            class="rounded-sm bg-gray-50 px-1 font-mono text-xs break-all"
            >{{ id }}</code
          >
          <span v-if="group.ids.length === 0" class="text-gray-700">–</span>
        </dd>
      </template>
    </dl>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import TagCustom from '@/components/tag/TagCustom.vue';
import FactList from '../../live/ui/FactList.vue';
import type { RealtimeFormat } from './format';
import { isActive, type Alert } from './model';
import { humanize, useRealtimeText } from './useRealtimeRows';

// `at`: the feed's time of the read, which says whether the alert is in force
const props = defineProps<{
  alert: Alert;
  terms: RealtimeFormat['terms'];
  at: number;
}>();

const { t } = useI18n();

const text = useRealtimeText();

const term = (key: string) => t(`viewers.realtime.terms.${props.terms}.${key}`);

const alertActive = computed(() => isActive(props.alert, props.at));

const alertFacts = computed(() => [
  { label: term('cause'), value: props.alert.cause },
  { label: term('effect'), value: props.alert.effect },
  { label: t('viewers.realtime.record.severity'), value: props.alert.severity },
  {
    label: t('viewers.realtime.record.periods'),
    value:
      props.alert.periods.length === 0
        ? t('viewers.realtime.period.always')
        : props.alert.periods.map(text.period).join('; '),
  },
  { label: t('viewers.realtime.record.id'), value: props.alert.id },
]);

const alertLanguages = computed(() => [
  ...new Set([
    ...Object.keys(props.alert.header),
    ...Object.keys(props.alert.description),
  ]),
]);

const affected = computed(() => [
  { label: term('affectedRoutes'), ids: props.alert.routes },
  { label: term('affectedStops'), ids: props.alert.stops },
  { label: term('affectedTrips'), ids: props.alert.trips },
]);
</script>
