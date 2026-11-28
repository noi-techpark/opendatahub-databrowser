<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Feeds view of a GBFS system through the content detail: the
discovery file's overview and one category per feed it lists, with the
decoded answer of the feed in the hash below -->
<template>
  <div class="flex flex-col" data-test="gbfs-feeds">
    <GeneratedDetail
      v-model:slug="slug"
      :view="detail.view"
      :data="detail.data"
    />
    <FeedPanel
      v-if="chosen != null"
      :url="chosen.url"
      :tree="chosen.body"
      :root-name="chosen.name"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import GeneratedDetail from '../../datasets/ui/common/GeneratedDetail.vue';
import type { LiveSize } from '../../live/livePoller';
import FeedPanel from '../../live/ui/FeedPanel.vue';
import { feedsDetail, overviewSlug } from './feedsDetail';
import type { Gbfs } from './gbfs';

const props = withDefaults(
  defineProps<{
    gbfs: Gbfs;
    size?: LiveSize;
    threshold: number;
  }>(),
  { size: undefined }
);

const { t } = useI18n();

const detail = computed(() =>
  feedsDetail({
    t,
    gbfs: props.gbfs,
    size: props.size,
    threshold: props.threshold,
  })
);

const slug = ref(overviewSlug);

const chosen = computed(() =>
  slug.value === overviewSlug
    ? undefined
    : props.gbfs.files.find((file) => file.name === slug.value)
);
</script>
