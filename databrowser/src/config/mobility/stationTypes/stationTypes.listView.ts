// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CellComponent } from '../../../domain/cellComponents/types';
import { ListViewConfig } from '../../../domain/datasets/config/types';
import { timeseriesCell } from '../../../domain/viewers/timeseries/cells/names';

export const stationTypesListView: ListViewConfig = {
  elements: [
    {
      title: 'Station name',
      component: CellComponent.StringCell,
      class: 'w-60',
      objectMapping: { text: 'sname' },
    },
    {
      title: 'Station code',
      component: CellComponent.TypeBasedCell,
      class: 'w-60',
      objectMapping: { data: 'scode' },
    },
    {
      title: 'Last 24 h',
      component: timeseriesCell.TimeseriesSparklineCell,
      class: 'w-40',
      sortable: false,
      filterable: false,
      objectMapping: { stationType: 'stype', stationCode: 'scode' },
      // The data type drawn per station type
      params: {
        ParkingStation: 'occupied',
        EChargingStation: 'number-available',
      },
    },
    {
      title: 'Station coordinate',
      component: CellComponent.GeoDataCell,
      class: 'w-42.5',
      objectMapping: {
        latitude: 'scoordinate.y',
        longitude: 'scoordinate.x',
      },
    },
    {
      title: 'Station metadata',
      component: CellComponent.JsonPreviewCell,
      class: 'w-52',
      objectMapping: { data: 'smetadata' },
    },
    {
      title: 'Station type',
      component: CellComponent.StringCell,
      class: 'w-40',
      objectMapping: { text: 'stype' },
    },
    {
      title: 'Station origin',
      component: CellComponent.TypeBasedCell,
      class: 'w-40',
      objectMapping: { data: 'sorigin' },
    },
    {
      title: 'Station active',
      component: CellComponent.TypeBasedCell,
      class: 'w-40',
      objectMapping: { data: 'sactive' },
    },
    {
      title: 'Parent name',
      component: CellComponent.TypeBasedCell,
      class: 'w-60',
      objectMapping: { data: 'pname' },
    },
  ],
  rowActions: ['timeseries.showInCharts', 'timeseries.goToTimeseries'],
};
