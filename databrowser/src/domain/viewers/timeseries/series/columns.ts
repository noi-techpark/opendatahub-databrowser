// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CellComponent } from '../../../cellComponents/types';
import { Column } from '../../../datasets/ui/tableView/types';
import { timeseriesCell } from '../cells/names';

type Title = (key: string) => string;

const column = (
  title: string,
  component: string,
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

const dataType = (title: string, withStation: boolean) =>
  column(
    title,
    timeseriesCell.SeriesDataTypeCell,
    {
      seriesKey: 'key',
      dataType: 'dataType',
      tname: 'tname',
      leaf: 'leaf',
      leafCount: 'leafCount',
      expanded: 'expanded',
      forecast: 'forecast',
      value: 'value',
      kind: 'kind',
      unit: 'unit',
      ...(withStation ? { stationName: 'stationName' } : {}),
    },
    'w-48 md:w-64'
  );

const value = (title: string) =>
  column(
    title,
    timeseriesCell.SeriesValueCell,
    { value: 'value', kind: 'kind' },
    'w-44'
  );

const validTime = (title: Title) =>
  column(
    title('validTime'),
    CellComponent.StringCell,
    { text: 'validTime' },
    'w-40'
  );

// The API sorts and counts nothing here, so no column sorts or filters
export const seriesColumns = (title: Title): Column[] => [
  dataType(title('dataType'), true),
  column(
    title('station'),
    timeseriesCell.SeriesStationCell,
    {
      name: 'stationName',
      code: 'stationCode',
      type: 'stationType',
      active: 'stationActive',
    },
    'w-60'
  ),
  value(title('value')),
  column(title('unit'), CellComponent.StringCell, { text: 'unit' }, 'w-28'),
  validTime(title),
  column(title('period'), CellComponent.StringCell, { text: 'period' }, 'w-28'),
];

// The leaves of one JSON series: its station and data type are the page's
export const leafColumns = (title: Title): Column[] => [
  dataType(title('path'), false),
  column(title('kind'), CellComponent.StringCell, { text: 'kindText' }, 'w-28'),
  value(title('latest')),
  validTime(title),
];
