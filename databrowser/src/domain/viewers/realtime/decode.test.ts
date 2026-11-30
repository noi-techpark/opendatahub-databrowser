// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RealtimeFormatId } from './format';
import { realtimeFormats } from './formats';

const read = (format: RealtimeFormatId, name: string) =>
  realtimeFormats[format].decode(
    new Response(
      readFileSync(`src/domain/viewers/realtime/__fixtures__/${name}`)
    ).body!
  );

describe('GTFS-RT JSON', () => {
  const json = (name: string) => read('gtfsRtJson', name);

  it('reads the vehicles of a recorded feed, each with a map feature', async () => {
    const feed = await json('sta-gtfs-rt-vehicle-positions.json');
    expect(feed.vehicles).toHaveLength(68);
    expect(feed.features).toHaveLength(68);
    expect(feed.vehicles[0]).toEqual({
      id: '2110',
      label: '182',
      tripId: '6.TA.82-182-26a-2.17.H',
      routeId: '82-182-26a-2',
      reportedAt: 1795771820000,
      status: 'STOPPED_AT',
      stopId: 'it:22021:2958:0:2724',
      position: [expect.any(Number), expect.any(Number)],
    });
  });

  it('reads the stop delays of recorded trip updates', async () => {
    const [trip] = (await json('sta-gtfs-rt-trip-updates.json')).trips;
    expect(trip).toMatchObject({
      tripId: '51.TA.6-250-B-26a-24.10.R',
      routeId: '6-250-B-26a-24',
      largestDelay: 1001,
      nextStop: { order: 14, stopId: 'it:22021:97:1:1559' },
    });
  });

  it('reads every translation of recorded alerts, Ladin included', async () => {
    const [alert] = (await json('sta-gtfs-rt-service-alerts.json')).alerts;
    expect(alert.header).toEqual({
      de: 'Markt',
      en: 'Market',
      it: 'Mercato',
      lld: 'Mercat',
    });
    expect(alert.periods).toHaveLength(6);
    expect(alert.stops).toEqual(['it:22021:465:0:5036', 'it:22021:465:0:5035']);
  });

  it('refuses an answer without a header', async () => {
    await expect(
      realtimeFormats.gtfsRtJson.decode(new Response('{"entity":[]}').body!)
    ).rejects.toMatchObject({ reason: 'format' });
  });
});

describe('SIRI', () => {
  it.each<[RealtimeFormatId, string, number]>([
    ['siriXml', 'sta-siri-vm.xml', 40],
    ['siriJson', 'sta-siri-vm.json', 4],
  ])('reads vehicles and their delay in %s', async (format, name, count) => {
    const feed = await read(format, name);
    expect(feed.vehicles).toHaveLength(count);
    expect(feed.features).toHaveLength(count);
    expect(feed.vehicles[0]).toMatchObject({
      id: '1868',
      label: '1868',
      routeId: 'it:apb:Line:03400S.26a',
      delay: 120,
    });
  });

  it.each<[RealtimeFormatId, string, number]>([
    ['siriXml', 'entur-siri-et.xml', 12],
    ['siriJson', 'entur-siri-et.json', 3],
  ])(
    'reads journeys with aimed and expected times in %s',
    async (format, name, count) => {
      const { trips } = await read(format, name);
      expect(trips).toHaveLength(count);
      const [stop] = trips[0].stops;
      expect(stop.arrivalDelay).toBe(
        Math.round((stop.expected! - stop.aimed!) / 1000)
      );
    }
  );

  it.each<[RealtimeFormatId, string, string]>([
    ['siriXml', 'entur-siri-sx.xml', 'SKY:Line:1'],
    ['siriJson', 'entur-siri-sx.json', 'SKY:Line:676'],
  ])(
    'reads situations and what they affect in %s',
    async (format, name, line) => {
      const [alert] = (await read(format, name)).alerts;
      expect(alert.routes).toEqual([line]);
      expect(alert.stops.length).toBeGreaterThan(0);
      expect(Object.keys(alert.header)).toEqual(['en']);
    }
  );

  it('reads an empty answer as nothing, with its facts', async () => {
    const feed = await read('siriXml', 'sta-siri-et-empty.xml');
    expect(feed.trips).toEqual([]);
    expect(feed.facts).toContainEqual({ key: 'producer', value: 'ENT' });
  });
});
