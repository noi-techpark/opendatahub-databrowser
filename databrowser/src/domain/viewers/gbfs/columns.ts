// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CellComponent } from '../../cellComponents/types';
import type { Column } from '../../datasets/ui/tableView/types';

// The system is read whole and filtered here, so no column sorts or filters
// through the API's header controls
export const column = (
  title: string,
  component: CellComponent,
  objectMapping: Record<string, string>,
  className: string
): Column => ({
  title,
  component,
  objectMapping,
  class: className,
  sortable: false,
  filterable: false,
  firstPropertyPath: undefined,
});
