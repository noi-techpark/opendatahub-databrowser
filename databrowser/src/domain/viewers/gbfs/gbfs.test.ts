// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FeedError } from '../../live/liveFeed';
import type { LiveOpen } from '../../live/livePoller';
import { loadGbfs } from './gbfs';

const base = 'https://gbfs.otp.opendatahub.com';

const recorded = (city: string, name: string) =>
  readFileSync(
    `src/domain/viewers/gbfs/__fixtures__/gbfs-${city}/${name}.json`,
    'utf8'
  );

// The feeds of a recorded system by URL; `failing` answer 503
const system = (city: 'merano' | 'bolzano', failing: string[] = []) => {
  const code = city === 'merano' ? 'me' : 'bz';
  const open: LiveOpen = async (url) => {
    const name = url.replace(`${base}/${code}/2.1/`, '').replace('.json', '');
    if (failing.includes(name)) throw new FeedError('status', 503);
    const text = recorded(city, name);
    return { body: new Response(text).body!, bytes: () => text.length };
  };
  return loadGbfs(
    `${base}/${code}/2.1/gbfs.json`,
    new Response(recorded(city, 'gbfs')).body!,
    open
  );
};

describe('loadGbfs', () => {
  it('joins the information and the status of each station', async () => {
    const gbfs = await system('merano');
    expect(gbfs.stations[0]).toMatchObject({
      id: '135754129',
      bikes: 0,
      docks: 1000,
      installed: false,
      renting: false,
      returning: true,
    });
    expect(gbfs.stationFeatures).toHaveLength(gbfs.stations.length);
  });

  it('names free vehicles by their type', async () => {
    const gbfs = await system('merano');
    expect(gbfs.vehicles.length).toBeGreaterThan(0);
    expect(gbfs.vehicles.every((vehicle) => vehicle.type != null)).toBe(true);
  });

  it('lists every feed of the discovery file with its state and size', async () => {
    const gbfs = await system('merano', ['system_regions']);
    expect(gbfs.files.map(({ name, state }) => [name, state])).toContainEqual([
      'system_regions',
      'failed',
    ]);
    const status = gbfs.files.find((file) => file.name === 'station_status')!;
    expect(status.bytes).toBe(recorded('merano', 'station_status').length);
    expect(gbfs.regions).toEqual([]);
  });

  it('reads the system, its hours and its vehicle types', async () => {
    const gbfs = await system('merano');
    expect(gbfs.system.map(({ key }) => key)).toContain('name');
    expect(gbfs.hours[0]).toMatchObject({ start: '00:00:00', end: '23:59:59' });
    expect(gbfs.vehicleTypes.length).toBeGreaterThan(0);
  });

  it('reads a system without stations as one', async () => {
    const gbfs = await system('bolzano');
    expect(gbfs.stations).toEqual([]);
    expect(gbfs.files[0]).toMatchObject({ name: 'gbfs', state: 'ok' });
  });
});
