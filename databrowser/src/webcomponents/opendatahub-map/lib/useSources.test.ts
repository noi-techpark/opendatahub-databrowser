// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { oldClustering, withClustering } from './useSources';

describe('withClustering', () => {
  it('asks geo-api for the old map radius and max zoom', () => {
    expect(oldClustering).toEqual({ radius: 50, maxZoom: 16 });
    expect(
      withClustering('http://t/{z}/{x}/{y}.pbf?keys=a', oldClustering)
    ).toBe(
      'http://t/{z}/{x}/{y}.pbf?keys=a&clusterradius=50&clustermaxzoom=16'
    );
  });

  it('starts the query string when there is none', () => {
    expect(
      withClustering('http://t/{z}/{x}/{y}.pbf', { radius: 80, maxZoom: 12 })
    ).toBe('http://t/{z}/{x}/{y}.pbf?clusterradius=80&clustermaxzoom=12');
  });

  it('keeps what the template already sets', () => {
    const tiles = 'http://t/{z}.pbf?clusterRadius=20&clustermaxzoom=9';
    expect(withClustering(tiles, oldClustering)).toBe(tiles);
  });
});
