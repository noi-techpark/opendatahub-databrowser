<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Add series: two entry points, by station and by timeseries, each a list
that drills into its series; filters that narrow and never gate; a tray that
keeps the selection across both and across closing. A drawer beside the
charts on a desktop, a bottom sheet on a phone -->
<template>
  <aside
    ref="root"
    role="dialog"
    :aria-labelledby="titleId"
    tabindex="-1"
    class="fixed inset-x-0 bottom-0 z-30 flex h-[85dvh] flex-col rounded-t-2xl bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.18)] outline-none md:sticky md:top-0 md:z-auto md:h-[calc(100dvh-var(--panel-top))] md:w-[28rem] md:shrink-0 md:self-start md:rounded-none md:border-l md:border-gray-300 md:shadow-none"
    :style="{ '--panel-top': `${Math.max(0, top)}px` }"
    data-test="add-series"
    @keydown.esc="emit('close')"
  >
    <div
      class="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-300 md:hidden"
      aria-hidden="true"
    ></div>
    <header
      class="flex items-center gap-2 rounded-t-2xl px-4 py-2 md:rounded-none md:bg-gray-50 md:py-3"
    >
      <h2 :id="titleId" class="text-lg font-semibold">
        {{ t('timeseries.charts.add.title') }}
      </h2>
      <button
        type="button"
        class="ml-auto flex size-8 items-center justify-center rounded-sm hover:bg-gray-100"
        :aria-label="t('timeseries.charts.add.close')"
        data-test="add-series-close"
        @click="emit('close')"
      >
        <IconClose class="size-5" aria-hidden="true" />
      </button>
    </header>

    <div
      role="tablist"
      :aria-label="t('timeseries.charts.add.tabs')"
      class="flex border-b border-gray-250"
      @keydown.left.prevent="moveTab(-1)"
      @keydown.right.prevent="moveTab(1)"
    >
      <button
        v-for="tab in TABS"
        :id="`${tabsId}-${tab}`"
        :key="tab"
        :ref="(el) => (tabButtons[tab] = el as HTMLButtonElement)"
        type="button"
        role="tab"
        :aria-selected="state.tab === tab"
        :aria-controls="`${tabsId}-panel`"
        :tabindex="state.tab === tab ? 0 : -1"
        class="-mb-px min-h-11 flex-1 border-b-[3px] px-2 py-2.5 font-semibold hover:bg-gray-50"
        :class="
          state.tab === tab
            ? 'border-green-500 text-green-500'
            : 'border-transparent text-gray-700'
        "
        :data-test="`add-series-tab-${tab}`"
        @click="update({ tab })"
      >
        {{ t(TAB_LABELS[tab]) }}
      </button>
    </div>

    <div
      :id="`${tabsId}-panel`"
      ref="tabpanel"
      role="tabpanel"
      :aria-labelledby="`${tabsId}-${state.tab}`"
      tabindex="-1"
      class="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
    >
      <QueryStatus
        v-if="sourcesPending || sourcesError != null"
        :pending="sourcesPending"
        :error="sourcesError"
        @retry="refetchSources"
      />
      <template v-else-if="state.tab === 'station'">
        <StationSeriesView
          v-if="state.station != null"
          ref="view"
          :station="state.station"
          :filters="state.filters"
          :sources="sources"
          :now="now.getTime()"
          :shown-series-keys="shownSeriesKeys"
          :selection="selection"
          @filters="update({ filters: $event })"
          @back="backFromStation"
        />
        <StationSearchView
          v-else
          ref="view"
          :text="state.stationQuery"
          :filters="state.filters"
          :sources="sources"
          :listed="session.listed"
          @search="update({ stationQuery: $event })"
          @filters="update({ filters: $event })"
          @open="update({ station: $event })"
          @handoff="handoffToTimeseries"
          @list="session.list"
        />
      </template>
      <template v-else>
        <DataTypeStationsView
          v-if="state.dataType != null"
          ref="view"
          :tname="state.dataType"
          :station-filter="state.stationFilter"
          :filters="state.filters"
          :sources="sources"
          :now="now.getTime()"
          :shown-series-keys="shownSeriesKeys"
          :selection="selection"
          @filters="update({ filters: $event })"
          @station-filter="update({ stationFilter: $event })"
          @back="update({ dataType: undefined, stationFilter: undefined })"
          @open-station="openStation"
        />
        <DataTypeListView
          v-else
          ref="view"
          :text="state.typeQuery"
          :filters="state.filters"
          :sources="sources"
          @search="update({ typeQuery: $event })"
          @filters="update({ filters: $event })"
          @open="update({ dataType: $event })"
          @handoff="handoffToStations"
        />
      </template>
    </div>

    <SelectionTray
      :series="selection.series.value"
      :panels="panels"
      :unit-of="unitOf"
      :target="state.target"
      @remove="selection.remove"
      @clear="selection.clear"
      @target="update({ target: $event })"
      @add="emit('add', selection.take(), state.target)"
    />
    <p
      class="sr-only"
      role="status"
      aria-live="polite"
      data-test="add-series-live"
    >
      {{ t('timeseries.charts.add.live', selection.series.value.length) }}
    </p>
    <p
      class="sr-only"
      role="status"
      aria-live="polite"
      data-test="add-series-results"
    >
      {{ resultStatus }}
    </p>
  </aside>
</template>

<script setup lang="ts">
import { useElementBounding, useIntervalFn, useNow } from '@vueuse/core';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  useId,
  useTemplateRef,
  watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import IconClose from '@/components/svg/IconClose.vue';
import { parseChartKey } from '../../chartKey';
import type { ChartPanel } from '../../chartsUrlState';
import type { PlacedSeries, PlacementTarget, UnitOf } from '../../placement';
import { seriesKey } from '../../seriesKey';
import type { AddSeriesSession, FocusableView } from './addSeriesSession';
import {
  stationTargetKey,
  type AddSeriesState,
  type AddSeriesTab,
  type StationTarget,
} from './addSeriesUrlState';
import DataTypeListView from './DataTypeListView.vue';
import DataTypeStationsView from './DataTypeStationsView.vue';
import QueryStatus from './QueryStatus.vue';
import { providePanelFocus } from './panelFocus';
import { provideResultStatus } from './resultStatus';
import { offsetIn, scrollToOffset } from './scrollPlace';
import SelectionTray from './SelectionTray.vue';
import StationSearchView from './StationSearchView.vue';
import StationSeriesView from './StationSeriesView.vue';
import { useSeriesSources } from './useAddSeriesQueries';

const props = defineProps<{
  state: AddSeriesState;
  panels: readonly ChartPanel[];
  // Chart keys on the charts already
  shown: readonly string[];
  unitOf: UnitOf;
  // The ticks and the places that outlive the panel
  session: AddSeriesSession;
  // Where the focus goes back to once the panel closes
  opener?: HTMLElement;
}>();

const emit = defineEmits<{
  update: [AddSeriesState];
  add: [series: PlacedSeries[], target: PlacementTarget];
  close: [];
}>();

const { t } = useI18n();

const TABS: readonly AddSeriesTab[] = ['station', 'timeseries'];
const TAB_LABELS: Record<AddSeriesTab, string> = {
  station: 'timeseries.charts.add.byStation',
  timeseries: 'timeseries.charts.add.byTimeseries',
};

// Ages are shown in minutes at the finest
const now = useNow({
  scheduler: (tick) => useIntervalFn(tick, 60_000),
});

// Every list names its series by distribution, so the catalog comes first
const {
  sources,
  isPending: sourcesPending,
  error: sourcesError,
  refetch: refetchSources,
} = useSeriesSources();
const selection = props.session.selection;
const resultStatus = provideResultStatus();

const shownSeriesKeys = computed(
  () =>
    new Set(
      props.shown.flatMap((key) => {
        const entry = parseChartKey(key);
        return entry == null ? [] : [seriesKey(entry.ref)];
      })
    )
);

const update = (patch: Partial<AddSeriesState>) =>
  emit('update', { ...props.state, ...patch });

// The text of one tab, searched in the other from the start
const handoffToTimeseries = () =>
  update({
    tab: 'timeseries',
    typeQuery: props.state.stationQuery,
    dataType: undefined,
  });
// A station opened to choose the parts of a JSON series goes back to the
// data type it came from, at the place it was left
let partsOrigin:
  { station: string; series: string; offset: number } | undefined;
let tabJump: 'parts' | 'return' | undefined;

const openStation = (
  station: StationTarget,
  series: string,
  button: HTMLElement
) => {
  partsOrigin = {
    station: stationTargetKey(station),
    series,
    offset: tabpanel.value == null ? 0 : offsetIn(tabpanel.value, button),
  };
  tabJump = 'parts';
  update({ tab: 'station', station });
};

const backFromStation = () => {
  const from = props.state.station && stationTargetKey(props.state.station);
  if (partsOrigin != null && partsOrigin.station === from) {
    tabJump = 'return';
    update({ tab: 'timeseries', station: undefined });
  } else {
    update({ station: undefined });
  }
};
const handoffToStations = () =>
  update({
    tab: 'station',
    stationQuery: props.state.typeQuery,
    station: undefined,
  });

const titleId = useId();
const tabsId = useId();
const tabButtons: Partial<Record<AddSeriesTab, HTMLButtonElement>> = {};

const moveTab = async (by: -1 | 1) => {
  const next =
    TABS[(TABS.indexOf(props.state.tab) + by + TABS.length) % TABS.length];
  update({ tab: next });
  await nextTick();
  tabButtons[next]?.focus();
};

const root = useTemplateRef<HTMLElement>('root');
const tabpanel = useTemplateRef<HTMLElement>('tabpanel');
const view = useTemplateRef<FocusableView>('view');

// The drawer sticks to the top of the window but starts below the header, so
// its height is what is left of the window under its top, which keeps the
// tray in view while the list scrolls
const { top } = useElementBounding(root);

onMounted(() => root.value?.focus());
onBeforeUnmount(() => props.opener?.focus());

// The entry of the list opened in a tab, if any
const drilledOf = (state: AddSeriesState): string | undefined => {
  if (state.tab === 'station') {
    return state.station && stationTargetKey(state.station);
  }
  return state.dataType;
};

// The focus never leaves the panel for the page, where Esc would not reach it
providePanelFocus(() => tabpanel.value?.focus());
const keepFocusInPanel = () => {
  if (!root.value?.contains(document.activeElement)) tabpanel.value?.focus();
};

// A drill-in replaces the list the focus was in, so the focus goes to its
// heading, and the list's place is kept. A step back restores the place and
// focuses the entry it opened; without a place kept, as after a deep link,
// the focus scrolls the entry into view, or goes to the search when the entry
// is not listed. A tab switch moves the focus itself, unless it opens a
// station to choose the parts of a JSON series, or comes back from one. The
// sources are apart, and the drill-in a string, so any other change of the
// state, a filter or a search, runs nothing here
watch(
  [() => props.state.tab, () => drilledOf(props.state)],
  async ([tab, drilled], [oldTab, oldDrilled]) => {
    const jump = tabJump;
    tabJump = undefined;
    if (tab !== oldTab) {
      if (jump == null) partsOrigin = undefined;
      else await focusAfterJump(jump);
      return;
    }
    if (drilled != null && oldDrilled == null) {
      props.session.keepPlace(tab, {
        key: drilled,
        scrollTop: tabpanel.value?.scrollTop ?? 0,
      });
    }
    await nextTick();
    if (drilled != null) {
      if (tabpanel.value != null) tabpanel.value.scrollTop = 0;
      await view.value?.focusEntry();
    } else {
      const place = props.session.placeOf(tab);
      const restore = place != null && place.key === oldDrilled;
      await view.value?.focusEntry(oldDrilled, { preventScroll: restore });
      if (restore && tabpanel.value != null) {
        tabpanel.value.scrollTop = place.scrollTop;
      }
    }
    keepFocusInPanel();
  }
);

const focusAfterJump = async (jump: 'parts' | 'return') => {
  const origin = partsOrigin;
  if (jump === 'return') partsOrigin = undefined;
  await nextTick();
  if (jump === 'parts' || origin == null || tabpanel.value == null) {
    if (tabpanel.value != null) tabpanel.value.scrollTop = 0;
    await view.value?.focusEntry();
  } else {
    await view.value?.focusEntry(origin.series, { preventScroll: true });
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && tabpanel.value.contains(focused)) {
      scrollToOffset(tabpanel.value, focused, origin.offset);
    }
  }
  keepFocusInPanel();
};

// The catalog is read before any list, which announce themselves
watch(
  sourcesPending,
  (pending) => {
    if (pending) resultStatus.value = t('timeseries.charts.add.loading');
  },
  { immediate: true }
);
</script>
