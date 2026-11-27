<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Feed view of a GBFS system: the discovery file and every feed it
lists, read or not, and the decoded answer of the one chosen -->
<template>
  <div class="flex flex-col" data-test="gbfs-feeds">
    <ContentAlignmentX class="flex flex-col gap-1 pt-4 text-sm">
      <h3 class="font-semibold">{{ t('viewers.gbfs.feeds.title') }}</h3>
      <p class="text-gray-700">
        {{
          t('viewers.gbfs.feeds.summary', {
            version: gbfs.version ?? '–',
            language: gbfs.language ?? '–',
            updated: time(gbfs.lastUpdated),
            ttl: gbfs.ttl ?? '–',
            read: size == null ? '–' : bytes(size.bytes),
            threshold: bytes(threshold),
          })
        }}
      </p>
    </ContentAlignmentX>
    <div class="flex min-w-0 flex-col pt-2">
      <TableContent
        :rows="fileRecords"
        :cols="fileCols"
        :show-detail="false"
        :selected-record-id="chosen?.name ?? null"
        @select="emit('update:feed', $event)"
      />
    </div>
    <FeedPanel
      v-if="chosen != null"
      :url="chosen.url"
      :facts="chosenFacts"
      :tree="chosen.body"
      :root-name="chosen.name"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import { CellComponent } from '../../cellComponents/types';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import type { LiveSize } from '../../live/livePoller';
import { byteSize, dateTime } from '../../live/liveTime';
import FeedPanel from '../../live/ui/FeedPanel.vue';
import { column } from './columns';
import type { Gbfs, GbfsFile } from './gbfs';

const props = withDefaults(
  defineProps<{
    gbfs: Gbfs;
    feed: string;
    size?: LiveSize;
    threshold: number;
  }>(),
  { size: undefined }
);

const emit = defineEmits<{ 'update:feed': [string] }>();

const { t } = useI18n();

const time = (ms?: number) => (ms == null ? '–' : dateTime(ms));

const bytes = (n: number) => {
  const { key, params } = byteSize(n);
  return t(key, params);
};

const fileCols = computed(() =>
  (
    [
      ['feed', 'name', 'w-44'],
      ['read', 'stateText', 'w-40'],
      ['updated', 'updatedText', 'w-44'],
      ['ttl', 'ttlText', 'w-16'],
      ['size', 'sizeText', 'w-20'],
    ] as const
  ).map(([title, key, className]) =>
    column(
      t(`viewers.gbfs.feeds.columns.${title}`),
      CellComponent.StringCell,
      { text: key },
      className
    )
  )
);

const stateText = (file: GbfsFile) =>
  file.state === 'failed'
    ? t('viewers.gbfs.feeds.failedWith', {
        reason: t(`live.error.${file.error}`, { status: '' }),
      })
    : t(`viewers.gbfs.feeds.states.${file.state}`);

const fileRecords = computed(() =>
  computeRecordRows(
    fileCols.value,
    props.gbfs.files.map((file) => ({
      ...file,
      stateText: stateText(file),
      updatedText: time(file.lastUpdated),
      ttlText:
        file.ttl == null ? '–' : t('viewers.gbfs.seconds', { s: file.ttl }),
      sizeText: file.bytes == null ? '–' : bytes(file.bytes),
    })),
    (file) => file.name
  )
);

const chosen = computed(() =>
  props.gbfs.files.find((file) => file.name === (props.feed || 'gbfs'))
);

const chosenFacts = computed(() => {
  const file = chosen.value;
  if (file == null) return [];
  return [
    {
      label: t('viewers.gbfs.feeds.columns.updated'),
      value: time(file.lastUpdated),
    },
    {
      label: t('viewers.gbfs.feeds.columns.ttl'),
      value:
        file.ttl == null ? '–' : t('viewers.gbfs.seconds', { s: file.ttl }),
    },
    { label: t('viewers.gbfs.feeds.columns.read'), value: stateText(file) },
  ];
});
</script>
