// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { DetailElements } from '../../domain/datasets/config/types';
import { timeseriesCell } from '../../domain/viewers/timeseries/cells/names';

// The series of a station. The slug is the one of the former Measurements
// category, so `#measurements` links still land here
export const timeseriesCategory: DetailElements = {
  name: 'Timeseries',
  slug: 'measurements',
  subcategories: [
    {
      name: 'Latest values',
      properties: [
        {
          title: '',
          component: timeseriesCell.SeriesTableCell,
          objectMapping: {
            stationType: 'data.0.stype',
            stationCode: 'data.0.scode',
          },
        },
      ],
    },
  ],
};
