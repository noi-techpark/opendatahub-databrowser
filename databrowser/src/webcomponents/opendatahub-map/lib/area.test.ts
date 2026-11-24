// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { bboxParameter, cellsPerTile, clusterExtent, tileZoomOf } from './area';

const range = { minzoom: 3, maxzoom: 16 };
const grid = { radius: 50, maxZoom: 16 };

describe('cluster area', () => {
  it('derives cells per tile edge from the radius like geo-api', () => {
    expect([10, 50, 200].map(cellsPerTile)).toEqual([30, 6, 2]);
  });

  it('requests tiles at floor(zoom) within the source range', () => {
    expect(tileZoomOf(9.9, 3, 16)).toBe(9);
    expect(tileZoomOf(18, 3, 16)).toBe(16);
    expect(tileZoomOf(1, 3, 16)).toBe(3);
  });

  it('is the grid cell around the centre', () => {
    const [west, south, east, north] = clusterExtent(
      [11.3551, 46.4997],
      9.4,
      range,
      grid
    );
    expect(west).toBeLessThanOrEqual(11.3551);
    expect(east).toBeGreaterThan(11.3551);
    expect(south).toBeLessThanOrEqual(46.4997);
    expect(north).toBeGreaterThan(46.4997);
    expect(east - west).toBeCloseTo(360 / 2 ** 9 / 6, 5);
  });

  it('has cell edges on the tile edges', () => {
    const [west, , east] = clusterExtent([11.3, 46.5], 5.5, range, grid);
    const tile = 360 / 2 ** 5;
    const tiles = (value: number) => (value + 180) / tile;
    expect(tiles(west) * 6).toBeCloseTo(Math.round(tiles(west) * 6), 4);
    expect(tiles(east) * 6).toBeCloseTo(Math.round(tiles(east) * 6), 4);
  });

  it('gets smaller as the zoom grows and as the radius shrinks', () => {
    const wide = clusterExtent([11.3, 46.5], 6, range, grid);
    const narrow = clusterExtent([11.3, 46.5], 12, range, grid);
    const fine = clusterExtent([11.3, 46.5], 6, range, { ...grid, radius: 10 });
    expect(wide[2] - wide[0]).toBeGreaterThan(narrow[2] - narrow[0]);
    expect(wide[2] - wide[0]).toBeGreaterThan(fine[2] - fine[0]);
  });

  it('shrinks to the point above the grid', () => {
    const [west, south, east, north] = clusterExtent(
      [11.3, 46.5],
      16,
      { minzoom: 3, maxzoom: 20 },
      { radius: 50, maxZoom: 14 }
    );
    expect(east - west).toBeLessThan(1e-4);
    expect(north - south).toBeLessThan(1e-4);
    expect(west).toBeLessThan(11.3);
    expect(east).toBeGreaterThan(11.3);
  });

  it('formats west,south,east,north', () => {
    expect(bboxParameter([1, 2, 3, 4])).toBe('1,2,3,4');
  });
});
