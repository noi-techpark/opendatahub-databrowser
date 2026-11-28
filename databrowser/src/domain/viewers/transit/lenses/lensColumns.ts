// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Column } from '../../../datasets/ui/tableView/types';
import { transitCell } from '../cells/names';

// A lens answers one fixed query, so its columns neither sort nor filter
export const lensColumn = (
  name: string,
  title: string,
  widthInPx: number
): Column => ({
  title,
  component: transitCell.TransitValueCell,
  objectMapping: { cell: `cells.${name}` },
  style: { widthInPx },
  sortable: false,
  filterable: false,
  firstPropertyPath: undefined,
});
