// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { mobilityConfigs } from '../../../../../config/mobility';
import { tourismConfigs } from '../../../../../config/tourism';
import { registeredRowActions, rowActionsOf } from './registerRowActions';

const configs = [
  ...Object.values(mobilityConfigs),
  ...Object.values(tourismConfigs),
];

describe('registered row actions', () => {
  it('has every action a list view names', () => {
    const named = configs.flatMap(
      (config) => config.views?.table?.rowActions ?? []
    );
    expect(named.length).toBeGreaterThan(0);
    for (const name of named) {
      expect(registeredRowActions).toHaveProperty([name]);
    }
  });

  it('gives the actions of the names in their order and skips unknown names', () => {
    expect(
      rowActionsOf([
        'timeseries.goToTimeseries',
        'nonsense',
        'timeseries.showInCharts',
      ])
    ).toEqual([
      registeredRowActions['timeseries.goToTimeseries'],
      registeredRowActions['timeseries.showInCharts'],
    ]);
    expect(rowActionsOf()).toEqual([]);
  });
});
