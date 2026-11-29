// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CellComponent } from '../../../cellComponents/types';
import { Column } from '../../../datasets/ui/tableView/types';
import { timeseriesCell } from '../cells/names';

type Title = (key: string) => string;

// The table sizes its columns to their content, so it reads in the full
// width of the list and in the content column of a station detail alike
const column = (
  title: string,
  component: string,
  objectMapping: Record<string, string>
): Column => ({
  title,
  component,
  objectMapping,
  sortable: false,
  filterable: false,
  firstPropertyPath: undefined,
});

const dataType = (title: string, withStation: boolean) =>
  column(title, timeseriesCell.SeriesDataTypeCell, {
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
  });

const value = (title: string) =>
  column(title, timeseriesCell.SeriesValueCell, {
    value: 'value',
    kind: 'kind',
  });

const validTime = (title: Title) =>
  column(title('validTime'), CellComponent.StringCell, { text: 'validTime' });

// The API sorts and counts nothing here, so no column sorts or filters
export const seriesColumns = (title: Title): Column[] => [
  dataType(title('dataType'), true),
  column(title('station'), timeseriesCell.SeriesStationCell, {
    name: 'stationName',
    code: 'stationCode',
    type: 'stationType',
    active: 'stationActive',
  }),
  value(title('value')),
  column(title('unit'), CellComponent.StringCell, { text: 'unit' }),
  validTime(title),
  column(title('period'), CellComponent.StringCell, { text: 'period' }),
];

// The leaves of one JSON series: its station and data type are the page's
export const leafColumns = (title: Title): Column[] => [
  dataType(title('path'), false),
  column(title('kind'), CellComponent.StringCell, { text: 'kindText' }),
  value(title('latest')),
  validTime(title),
];
