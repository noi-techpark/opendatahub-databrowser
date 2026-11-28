<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The frame of a realtime list body: the sub-bar with the feed's read
state, the Feed view, the states before a first read, the filter chips and
the toolbox. The entity's view and filters come in its slots -->
<template>
  <section
    class="flex min-h-0 flex-1 flex-col justify-start overflow-y-auto"
    data-test="realtime-body"
  >
    <LivePageBar :live="live" :url="url" :tabs="tabs" :summary="summary">
      <template v-if="$slots.mode && state.tab === 'view' && ready" #mode>
        <slot name="mode" />
      </template>
    </LivePageBar>

    <FeedPanel
      v-if="state.tab === 'feed'"
      :url="accessUrl"
      :facts="facts"
      :tree="feed?.tree"
      :root-name="formatName"
    >
      <LiveState
        v-if="!ready"
        :status="live.status.value"
        :url="accessUrl"
        :noun="noun"
        :format="formatName"
        :interval="live.policy.value.interval"
      />
    </FeedPanel>

    <LiveState
      v-else-if="!ready"
      :status="live.status.value"
      :url="accessUrl"
      :noun="noun"
      :format="formatName"
      :interval="live.policy.value.interval"
    />

    <template v-else>
      <LiveStaleNotice :live="live" />
      <FilterChips :chips="chips" @clear="emit('clear', $event)" />
      <div class="flex min-h-0 flex-1 overflow-y-auto">
        <slot />
        <ToolBox>
          <ToolBoxSection
            :sectionKey="ToolBoxSectionKey.FILTERS"
            :title="t('viewers.realtime.filters.title')"
            :iconComponent="IconFilter"
          >
            <slot name="filters" />
          </ToolBoxSection>
        </ToolBox>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import IconFilter from '@/components/svg/IconFilter.vue';
import ToolBox from '../../datasets/ui/toolBox/ToolBox.vue';
import ToolBoxSection from '../../datasets/ui/toolBox/ToolBoxSection.vue';
import { ToolBoxSectionKey } from '../../datasets/ui/toolBox/types';
import FeedPanel from '../../live/ui/FeedPanel.vue';
import FilterChips from '../../datasets/ui/tableView/filter/FilterChips.vue';
import LivePageBar from '../../live/ui/LivePageBar.vue';
import LiveStaleNotice from '../../live/ui/LiveStaleNotice.vue';
import LiveState from '../../live/ui/LiveState.vue';
import type { FilterChip } from './useRealtimeLines';
import type { RealtimeListPage } from './useRealtimeListPage';

const props = defineProps<{ page: RealtimeListPage; chips: FilterChip[] }>();

const emit = defineEmits<{ clear: [string] }>();

const { t } = useI18n();

// The body makes the page once; taken apart, its refs unwrap in the template
const {
  tabs,
  state,
  live,
  url,
  summary,
  ready,
  accessUrl,
  facts,
  feed,
  formatName,
  noun,
} = props.page;
</script>
