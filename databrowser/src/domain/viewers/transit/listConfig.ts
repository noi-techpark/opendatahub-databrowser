// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RouteLocationRaw } from 'vue-router';
import { CellComponent } from '../../cellComponents/types';
import type { ListElements } from '../../datasets/config/types';
import type { ListViewConfigWithType } from '../../datasets/view/types';
import type { ColumnDescriptor, Row, TypeDescriptor } from './api/types';
import { displayOf, type CellValue, type Translate } from './present';
import { transitCell } from './cells/names';

// The configurations of the configured bodies, generated from the composed
// descriptor instead of written per dataset

const widthOf = (column: ColumnDescriptor) => {
  switch (column.type) {
    case 'xml':
      return 384;
    case 'refs':
      return 320;
    case 'boolean':
      return 112;
    case 'integer':
    case 'number':
    case 'latitude':
    case 'longitude':
    case 'date':
      return 128;
    case 'time':
      return 200;
    default:
      return column.ref != null || column.type === 'id' ? 256 : 192;
  }
};

// Room for the title and the header's sort and filter marks
const titleRoom = (column: ColumnDescriptor) =>
  (column.title ?? column.name).length * 10 + (column.filterable ? 90 : 40);

const usesValueCell = (column: ColumnDescriptor) =>
  column.ref != null || column.type === 'xml' || column.type === 'id';

// Untyped archive files and NeTEx nodes have no typed model.
export const isNodeType = (type: TypeDescriptor) =>
  type.layer == null || type.columns.some((column) => column.type === 'xml');

// The types of the archive; a type of the descriptor whose file the archive
// lacks has no entity
export const presentTypes = (types: TypeDescriptor[]) =>
  types.filter((type) => type.present);

// The declared target types of a reference that the archive has; with
// several, only the service knows which one holds an id
export const targetsOf = (
  column: ColumnDescriptor,
  present: TypeDescriptor[]
) =>
  (column.ref?.types ?? []).filter((name) =>
    present.some((type) => type.name === name)
  );

// Where a reference leads, undefined while its target is not known
export type TargetLocation = (
  column: ColumnDescriptor,
  id: string
) => RouteLocationRaw | undefined;

export const tableConfig = (type: TypeDescriptor): ListViewConfigWithType => ({
  type: 'table',
  elements: type.columns.map((c): ListElements => {
    const element: ListElements = {
      title: c.title ?? c.name,
      component: usesValueCell(c)
        ? transitCell.TransitValueCell
        : CellComponent.StringCell,
      objectMapping: usesValueCell(c)
        ? { cell: `cells.${c.name}` }
        : { text: `display.${c.name}` },
      style: { widthInPx: Math.max(widthOf(c), titleRoom(c)) },
      sortable: c.filterable,
      filterable: c.filterable,
    };
    return c.filterable
      ? { ...element, params: { filterPath: c.name } }
      : element;
  }),
});

export interface RowModel {
  _id: string;
  display: Record<string, string | undefined>;
  cells: Record<string, CellValue>;
}

const cellOf = (
  column: ColumnDescriptor,
  raw: string | null,
  display: string | undefined,
  targetLocation: TargetLocation
): CellValue => {
  if (raw == null || raw === '') return { text: '–' };
  if (column.type === 'xml') return { text: display ?? '', mono: true };
  return { text: raw, mono: true, to: targetLocation(column, raw) };
};

export const rowModel = (
  t: Translate,
  type: TypeDescriptor,
  row: Row,
  targetLocation: TargetLocation
): RowModel => {
  const display: RowModel['display'] = {};
  const cells: RowModel['cells'] = {};
  type.columns.forEach((c) => {
    const raw = row[c.name] ?? null;
    display[c.name] = displayOf(t, c, raw);
    if (usesValueCell(c)) {
      cells[c.name] = cellOf(c, raw, display[c.name], targetLocation);
    }
  });
  return { _id: row._id, display, cells };
};

/** A table row: a value the archive leaves empty reads "–" as in every column of the table. */
export const tableRowModel = (
  t: Translate,
  type: TypeDescriptor,
  row: Row,
  targetLocation: TargetLocation
): RowModel => {
  const model = rowModel(t, type, row, targetLocation);
  return {
    ...model,
    display: Object.fromEntries(
      Object.entries(model.display).map(([name, text]) => [name, text ?? '–'])
    ),
  };
};
