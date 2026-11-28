// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { mobilityConfigs } from '../../config/mobility';
import { tourismConfigs } from '../../config/tourism';
import { coreCells } from '../cellComponents/plugins/registerCellComponents';
import { liveCells } from '../live/cells';
import { viewerCells, viewerRowActions } from './extensions';

describe('the cells and row actions of the viewers', () => {
  it('take no name twice across the core, live and viewer cells', () => {
    const names = [...coreCells, ...liveCells, ...viewerCells].map(
      ([name]) => name
    );
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });

  it('register every row action a list view names', () => {
    const named = [
      ...Object.values(mobilityConfigs),
      ...Object.values(tourismConfigs),
    ].flatMap((config) => config.views?.table?.rowActions ?? []);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((name) => viewerRowActions[name] == null)).toEqual([]);
  });
});
