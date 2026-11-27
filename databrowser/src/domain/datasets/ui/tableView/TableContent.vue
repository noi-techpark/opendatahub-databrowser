<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <TableWithStickyHeader id="dataset-table">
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
          recordLocation == null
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
          <TableDataEmpty />
        </TableCell>
      </tr>
      <template v-for="(row, rowIndex) in rows" :key="row.recordId ?? rowIndex">
        <tr
          class="hover:bg-green-400/10"
          :class="{
            'bg-green-400/10':
              selectedRecordId === undefined
                ? rowIndex === selectedRowIndex
                : row.recordId === selectedRecordId,
            'cursor-pointer focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden focus-visible:ring-inset':
              selectedRecordId !== undefined,
          }"
          :tabindex="selectedRecordId === undefined ? undefined : 0"
          :aria-current="
            selectedRecordId !== undefined && row.recordId === selectedRecordId
              ? 'true'
              : undefined
          "
          @click="selectRow(rowIndex, row.recordId)"
          @keydown.enter.space.self.prevent="
            selectedRecordId !== undefined && selectRow(rowIndex, row.recordId)
          "
          @dblclick="rowDblClicked(row.recordId)"
        >
          <TableCell v-if="!!slots['row-start']">
            <slot name="row-start" :row="row" :row-index="rowIndex"></slot>
          </TableCell>
          <TableCell
            v-for="(col, colIndex) in cols"
            :key="col.title"
            class="relative mix-blend-multiply"
          >
            <ComponentRenderer
              :tag-name="col.component"
              :attributes="row.values[colIndex]"
            />
          </TableCell>
          <TableCell
            v-if="showLinkColumn"
            class="sticky right-0 bg-white shadow-table-static-col"
          >
            <TableLinks
              :record-id="row.recordId"
              :detail-location="
                row.recordId == null
                  ? undefined
                  : recordLocation?.(row.recordId)
              "
              :show-edit="showEdit"
              :show-delete="showDelete"
              :show-duplicate="showDuplicate"
              :show-force-sync="canForceSync(row.data as RecordActionsData)"
              :show-push="showPush"
              :row-actions="rowActions"
              :compact="compactLinks"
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
import { computed, toRefs, useSlots } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ComponentRenderer from '../../../../components/componentRenderer/ComponentRenderer.vue';
import TableCell from '../../../../components/table/TableCell.vue';
import TableHeaderCell from '../../../../components/table/TableHeaderCell.vue';
import TableWithStickyHeader from '../../../../components/table/TableWithStickyHeader.vue';
import { RecordId } from '../../types';
import SortAndFilterHeader from './SortAndFilterHeader.vue';
import TableDataEmpty from './TableDataEmpty.vue';
import TableLinks from './TableLinks.vue';
import { RecordValues } from './load/types';
import { Column, RecordActionsData, RecordLocation, RowAction } from './types';
import { useTableRowSelection } from './useTableRowSelection';
import { useHeaderAlert } from '@/layouts/useHeaderAlert';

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
    showPush?: boolean;
    canForceSync?: (row: RecordActionsData) => boolean;
    rowActions?: RowAction[];
    // The links of a row stack on a phone, so the sticky column stays narrow
    compactLinks?: boolean;
    // A row selected from outside, such as a pin on a map beside the table;
    // null is no selection, undefined leaves the selection to the table
    selectedRecordId?: RecordId | null;
  }>(),
  {
    recordLocation: undefined,
    showEdit: false,
    showDelete: false,
    showDuplicate: false,
    showPush: false,
    canForceSync: () => false,
    rowActions: () => [],
    compactLinks: false,
    selectedRecordId: undefined,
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

defineSlots<{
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

const selectRow = (rowIndex: number, recordId: RecordId) => {
  rowClicked(rowIndex);
  if (recordId != null) emit('select', recordId);
};

const showLinkColumn = computed(() => props.showDetail || props.showEdit);

const linkColumnClass = computed(() =>
  props.compactLinks ? 'w-16 md:w-32' : 'w-28 md:w-32'
);

const columnCount = computed(
  () => cols.value.length + 1 + (slots['row-start'] ? 1 : 0)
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
