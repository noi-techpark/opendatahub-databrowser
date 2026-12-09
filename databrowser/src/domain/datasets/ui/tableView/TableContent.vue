<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <TableWithStickyHeader id="dataset-table" :layout="layout">
    <template #colgroup-cols>
      <col v-if="!!slots['row-start']" class="w-12" />
      <col
        v-for="col in cols"
        :key="col.title"
        :class="col.class"
        :style="col.style?.widthInPx ? `width:${col.style?.widthInPx}px` : null"
      />
      <col v-if="showLinkColumn" :class="linkColumnClass" />
    </template>

    <template #header-cols>
      <TableHeaderCell v-if="!!slots['row-start']" />
      <TableHeaderCell v-for="col in cols" :key="col.title">
        <SortAndFilterHeader
          :title="col.title"
          :property-path="col.firstPropertyPath"
          :reference-base-path="col.params?.referenceBasePath"
          :is-deprecated="getHasDeprecationInfo(col)"
          :sortable="col.sortable"
          :filterable="col.filterable"
        />
      </TableHeaderCell>
      <TableHeaderCell v-if="showLinkColumn" class="sticky right-0 bg-gray-50">
        {{
          recordLocation == null || rowIsLink
            ? t('datasets.listView.viewLinks.actions.short')
            : t('datasets.listView.colDetail')
        }}
      </TableHeaderCell>
    </template>

    <template #body-rows>
      <tr v-if="rows.length === 0">
        <TableCell
          :colspan="columnCount"
          class="border-none"
          data-test="dataset-table-no-results"
        >
          <slot v-if="!!slots.empty" name="empty"></slot>
          <TableDataEmpty v-else />
        </TableCell>
      </tr>
      <template v-for="(row, rowIndex) in rows" :key="row.recordId ?? rowIndex">
        <tr
          class="hover:bg-green-400/10"
          :class="[
            rowIsLink ? rowLinkClass : undefined,
            {
              'bg-green-400/10':
                selectedRecordId === undefined
                  ? rowIndex === selectedRowIndex
                  : row.recordId === selectedRecordId,
              'cursor-pointer focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden focus-visible:ring-inset':
                selectsRows,
            },
          ]"
          :tabindex="selectsRows ? 0 : undefined"
          :aria-current="
            selectedRecordId !== undefined && row.recordId === selectedRecordId
              ? 'true'
              : undefined
          "
          :data-test="rowIsLink ? 'table-row-link' : undefined"
          data-tour="row"
          :data-tour-key="row.recordId"
          :data-tour-index="rowIndex"
          @click="selectsRows && onRowClick($event, rowIndex, row.recordId)"
          @keydown.enter.space.self.prevent="
            selectsRows && selectRow(rowIndex, row.recordId)
          "
          @dblclick="!rowIsLink && rowDblClicked(row.recordId)"
        >
          <TableCell v-if="!!slots['row-start']">
            <slot name="row-start" :row="row" :row-index="rowIndex"></slot>
          </TableCell>
          <TableCell
            v-for="(col, colIndex) in cols"
            :key="col.title"
            :id="
              rowIsLink && colIndex === 0 ? `${rowsId}-${rowIndex}` : undefined
            "
            class="relative mix-blend-multiply"
          >
            <ComponentRenderer
              :tag-name="col.component"
              :attributes="row.values[colIndex]"
            />
            <RouterLink
              v-for="id in rowLinkIds(row, colIndex)"
              :key="id"
              :to="recordLocation!(id)"
              :aria-labelledby="`${rowsId}-${rowIndex}`"
              class="absolute inset-0 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden focus-visible:ring-inset"
              data-row-link
              data-test="table-row-anchor"
              data-tour="row-anchor"
            />
          </TableCell>
          <TableCell
            v-if="showLinkColumn"
            class="sticky right-0 bg-white shadow-table-static-col"
          >
            <TableLinks
              :record-id="row.recordId"
              :detail-location="
                row.recordId == null || rowIsLink
                  ? undefined
                  : recordLocation?.(row.recordId)
              "
              :single="rowIsLink"
              :show-edit="showEdit"
              :show-delete="showDelete"
              :show-duplicate="showDuplicate"
              :show-force-sync="canForceSync(row.data as RecordActionsData)"
              :show-push="canPush(row.data as RecordActionsData)"
              :row-actions="rowActions"
              @edit="emit('edit', row.recordId)"
              @delete="emit('delete', row.recordId)"
              @refresh="emit('refresh')"
              @duplicate="emit('duplicate', row.data as RecordActionsData)"
              @push="emit('push', row.data as RecordActionsData)"
              @sync="emit('sync', row.data as RecordActionsData)"
              @row-action="runRowAction($event, row.data)"
            />
          </TableCell>
        </tr>
        <slot
          name="row-after"
          :row="row"
          :row-index="rowIndex"
          :colspan="columnCount"
        ></slot>
      </template>
    </template>
  </TableWithStickyHeader>
</template>

<script setup lang="ts">
import { computed, toRefs, useId, useSlots } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import ComponentRenderer from '../../../../components/componentRenderer/ComponentRenderer.vue';
import TableCell from '../../../../components/table/TableCell.vue';
import TableHeaderCell from '../../../../components/table/TableHeaderCell.vue';
import TableWithStickyHeader from '../../../../components/table/TableWithStickyHeader.vue';
import type { TableLayout } from '../../../../components/table/types';
import { RecordId } from '../../types';
import SortAndFilterHeader from './SortAndFilterHeader.vue';
import TableDataEmpty from './TableDataEmpty.vue';
import TableLinks from './TableLinks.vue';
import { RecordValues } from './load/types';
import { Column, RecordActionsData, RecordLocation, RowAction } from './types';
import { useTableRowSelection } from './useTableRowSelection';
import { useHeaderAlert } from '@/layouts/useHeaderAlert';
import { useNarrowScreen } from '@/components/utils/useNarrowScreen';

const { t } = useI18n();
const router = useRouter();
const { fire: fireAlert } = useHeaderAlert();

const props = withDefaults(
  defineProps<{
    rows: RecordValues[];
    cols: Column[];
    showDetail: boolean;
    recordLocation?: RecordLocation;
    showEdit?: boolean;
    showDelete?: boolean;
    showDuplicate?: boolean;
    canPush?: (row: RecordActionsData) => boolean;
    canForceSync?: (row: RecordActionsData) => boolean;
    rowActions?: RowAction[];
    // A row selected from outside, such as a pin on a map beside the table;
    // null is no selection, undefined leaves the selection to the table
    selectedRecordId?: RecordId | null;
    layout?: TableLayout;
  }>(),
  {
    recordLocation: undefined,
    showEdit: false,
    showDelete: false,
    showDuplicate: false,
    canPush: () => false,
    canForceSync: () => false,
    rowActions: () => [],
    selectedRecordId: undefined,
    layout: 'fixed',
  }
);

const emit = defineEmits<{
  edit: [recordId: RecordId];
  delete: [recordId: RecordId];
  refresh: [];
  duplicate: [row: RecordActionsData];
  push: [row: RecordActionsData];
  sync: [row: RecordActionsData];
  select: [recordId: string];
}>();

// `empty` takes the place of the page-wide empty state, for a table that
// shares the page with other parts; given, it replaces it even when it
// renders nothing
defineSlots<{
  empty?: () => unknown;
  'row-start'?: (props: { row: RecordValues; rowIndex: number }) => unknown;
  'row-after'?: (props: {
    row: RecordValues;
    rowIndex: number;
    colspan: number;
  }) => unknown;
}>();

const slots = useSlots();

const { rows, cols, recordLocation } = toRefs(props);

const { selectedRowIndex, rowClicked, rowDblClicked } = useTableRowSelection(
  rows,
  recordLocation
);

// On a phone the row is the link to its record and the column holds only the
// row's actions; a table whose rows are selected from outside keeps selecting
const narrow = useNarrowScreen();
const rowIsLink = computed(
  () =>
    narrow.value &&
    props.recordLocation != null &&
    props.selectedRecordId === undefined
);
const selectsRows = computed(() => props.selectedRecordId !== undefined);

// A row that is a link is one anchor stretched over it, so it opens in a new
// tab and screen readers announce it; what a cell holds that acts on its own
// stays above the anchor
const rowsId = useId();
const rowLinkClass =
  'relative [&_a:not([data-row-link])]:relative [&_a:not([data-row-link])]:z-10 [&_button]:relative [&_button]:z-10 [&_input]:relative [&_input]:z-10';

// Zero or one id, as a list: a v-if would leave a placeholder node in every
// cell of the wide table
const rowLinkIds = (row: RecordValues, colIndex: number): string[] =>
  rowIsLink.value && colIndex === 0 && row.recordId != null
    ? [row.recordId]
    : [];

const selectRow = (rowIndex: number, recordId: RecordId) => {
  rowClicked(rowIndex);
  if (recordId != null) emit('select', recordId);
};

const interactive =
  'a, button, input, select, label, textarea, summary, [role="button"]';

// What a cell holds that acts on its own does its own work
const onRowClick = (
  event: MouseEvent,
  rowIndex: number,
  recordId: RecordId
) => {
  const inner = (event.target as Element).closest(interactive);
  if (inner == null || !(event.currentTarget as Element).contains(inner)) {
    selectRow(rowIndex, recordId);
  }
};

const hasRowActions = computed(
  () =>
    props.showEdit ||
    props.showDelete ||
    props.showDuplicate ||
    props.rowActions.length > 0 ||
    rows.value.some(
      (row) =>
        props.canPush(row.data as RecordActionsData) ||
        props.canForceSync(row.data as RecordActionsData)
    )
);

// A row that is its own link leaves the column nothing to hold but actions
const showLinkColumn = computed(() =>
  rowIsLink.value ? hasRowActions.value : props.showDetail || props.showEdit
);

const linkColumnClass = computed(() =>
  rowIsLink.value ? 'w-16' : 'w-28 md:w-32'
);

const columnCount = computed(
  () =>
    cols.value.length +
    (showLinkColumn.value ? 1 : 0) +
    (slots['row-start'] ? 1 : 0)
);

const getHasDeprecationInfo = (col: Column) =>
  col.deprecationInfo && col.deprecationInfo.length > 0;

// A failed action is reported to the person and rethrown to the page's error
// capture
const runRowAction = async (action: RowAction, row: unknown) => {
  try {
    await router.push(
      await action.run(row, { recordLocation: props.recordLocation })
    );
  } catch (error) {
    fireAlert({
      title: t('datasets.listView.rowActionFailed', {
        action: t(action.labelKey),
      }),
      content: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};
</script>
