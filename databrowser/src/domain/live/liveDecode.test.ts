// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import recordedEmpty from './__fixtures__/gtfs-empty.json?raw';
import recordedGtfs from './__fixtures__/gtfs.json?raw';
import recordedSiri from './__fixtures__/siri.xml?raw';
import { decodeGtfsRtJson, decodeSiriVm } from './liveDecode';
import { FeedError } from './liveFeed';

const gtfs = (text: string) => decodeGtfsRtJson(new Response(text).body!);

const siriVm = (text: string) => decodeSiriVm(new Response(text).body!);

describe('decodeGtfsRtJson', () => {
  const feed = (entity: unknown[]) => JSON.stringify({ entity });

  it('decodes the vehicles of a recorded feed', async () => {
    expect(await gtfs(recordedGtfs)).toHaveLength(3);
  });

  it('keeps the vehicle label and the route, and titles a vehicle by its label', async () => {
    const vehicles = await gtfs(recordedGtfs);
    expect(
      vehicles.map(({ title, properties }) => [
        title,
        properties!.vehicle_label,
        properties!.route_id,
      ])
    ).toEqual([
      ['136', '136', '80-136-26a-1'],
      ['N35', 'N35', '1-B35-N-26a-2'],
      ['201', '201', '1-201-26a-5'],
    ]);
  });

  it('titles a vehicle without a label by its id, never by its route', async () => {
    const [only] = await gtfs(
      feed([
        {
          id: 'e1',
          vehicle: {
            trip: { route_id: 'R7' },
            position: { latitude: 46, longitude: 11 },
          },
        },
      ])
    );
    expect(only).toMatchObject({ id: 'e1', title: 'e1' });
    expect(only!.properties).toMatchObject({ route_id: 'R7' });
  });

  it('decodes a recorded feed without entities as no vehicles', async () => {
    expect(await gtfs(recordedEmpty)).toEqual([]);
  });

  it('names a vehicle by its label, else its id, else its entity', async () => {
    const [only] = await gtfs(
      feed([
        { id: 'e1', vehicle: { position: { latitude: 46, longitude: 11 } } },
      ])
    );
    expect(only).toMatchObject({ id: 'e1', title: 'e1' });
  });

  it('carries the motion fields of a vehicle', async () => {
    const [only] = await gtfs(
      feed([
        {
          id: 'v',
          vehicle: {
            position: { latitude: 46, longitude: 11, bearing: 90, speed: 7.5 },
            timestamp: '1795642161',
          },
        },
      ])
    );
    expect(only!.properties).toMatchObject({
      bearing: 90,
      speed: 7.5,
      timestamp: 1795642161,
    });
  });

  it.each([
    ['no position', { id: 'a', vehicle: {} }],
    ['no vehicle', { id: 'b' }],
    [
      'latitude out of range',
      { id: 'c', vehicle: { position: { latitude: 95, longitude: 11 } } },
    ],
    [
      'longitude out of range',
      { id: 'd', vehicle: { position: { latitude: 46, longitude: 181 } } },
    ],
    [
      'a coordinate that is not a number',
      { id: 'e', vehicle: { position: { latitude: 'north', longitude: 11 } } },
    ],
    ['an entity that is not an object', 'text'],
  ])('leaves out an entity with %s', async (_, entity) => {
    expect(await gtfs(feed([entity]))).toEqual([]);
  });

  it('keeps the last of two vehicles with the same id', async () => {
    const position = (latitude: number) => ({ latitude, longitude: 11 });
    const features = await gtfs(
      feed([
        { id: 'same', vehicle: { position: position(46) } },
        { id: 'same', vehicle: { position: position(47) } },
      ])
    );
    expect(features).toHaveLength(1);
    expect(features[0]!.geometry).toMatchObject({ coordinates: [11, 47] });
  });

  it('refuses what is not a feed', async () => {
    await expect(gtfs('not json')).rejects.toThrow(FeedError);
    expect(await gtfs('{"header":{}}')).toEqual([]);
    await expect(gtfs('[]')).rejects.toThrow(FeedError);
  });
});

describe('decodeSiriVm', () => {
  const siri = (journey: string) =>
    `<Siri xmlns="http://www.siri.org.uk/siri"><ServiceDelivery><VehicleMonitoringDelivery><VehicleActivity><RecordedAtTime>2026-11-25T10:00:00Z</RecordedAtTime><MonitoredVehicleJourney>${journey}</MonitoredVehicleJourney></VehicleActivity></VehicleMonitoringDelivery></ServiceDelivery></Siri>`;
  const place =
    '<VehicleLocation><Longitude>11.3</Longitude><Latitude>46.5</Latitude></VehicleLocation>';

  it('decodes the vehicles of a recorded answer', async () => {
    expect(await siriVm(recordedSiri)).toHaveLength(3);
  });

  it('keeps the published line name, the line and the destination of a recorded answer', async () => {
    expect(
      (await siriVm(recordedSiri)).map(({ title, properties }) => [
        title,
        properties!.published_line_name,
        properties!.line_ref,
        properties!.direction_name,
      ])
    ).toEqual([
      ['1868', '1868', 'it:apb:Line:03400S.26a', 'Fortezza'],
      ['7040', '7040', 'it:apb:Line:03250S.26a', 'Laces'],
      ['17178', '17178', 'it:apb:Line:03102T.26a', 'Brennero'],
    ]);
  });

  it('leaves the destination out when the journey names none', async () => {
    const [only] = await siriVm(siri(`<VehicleRef>V1</VehicleRef>${place}`));
    expect(only!.properties).not.toHaveProperty('direction_name');
  });

  it('falls back to the journey reference for the id and to the line for the title', async () => {
    const [only] = await siriVm(
      siri(
        `<LineRef>L1</LineRef><FramedVehicleJourneyRef><DatedVehicleJourneyRef>J9</DatedVehicleJourneyRef></FramedVehicleJourneyRef>${place}`
      )
    );
    expect(only).toMatchObject({ id: 'J9', title: 'L1' });
  });

  it('carries the bearing', async () => {
    const [only] = await siriVm(
      siri(`<VehicleRef>7</VehicleRef><Bearing>270</Bearing>${place}`)
    );
    expect(only!.properties).toMatchObject({ bearing: 270 });
  });

  it.each([
    ['no location', '<VehicleRef>7</VehicleRef>'],
    [
      'a latitude out of range',
      '<VehicleRef>7</VehicleRef><VehicleLocation><Longitude>11</Longitude><Latitude>99</Latitude></VehicleLocation>',
    ],
    ['no name at all', place],
  ])('leaves out an activity with %s', async (_, journey) => {
    expect(await siriVm(siri(journey))).toEqual([]);
  });

  it('reads text as text, never as markup', async () => {
    const [only] = await siriVm(
      siri(
        `<VehicleRef>7</VehicleRef><PublishedLineName>&lt;img src=x onerror=alert(1)&gt;</PublishedLineName>${place}`
      )
    );
    expect(only!.title).toBe('<img src=x onerror=alert(1)>');
  });

  it('refuses an answer that declares a document type or entities, unread', async () => {
    const bomb = `<?xml version="1.0"?><!DOCTYPE Siri [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;">]><Siri><ServiceDelivery><VehicleMonitoringDelivery><VehicleActivity><MonitoredVehicleJourney><VehicleRef>&b;</VehicleRef><VehicleLocation><Longitude>11</Longitude><Latitude>46</Latitude></VehicleLocation></MonitoredVehicleJourney></VehicleActivity></VehicleMonitoringDelivery></ServiceDelivery></Siri>`;
    await expect(siriVm(bomb)).rejects.toThrow(FeedError);
    await expect(siriVm('<!doctype Siri><Siri/>')).rejects.toThrow(FeedError);
    const external = `<?xml version="1.0"?><!ENTITY xxe SYSTEM "file:///etc/passwd"><Siri/>`;
    await expect(siriVm(external)).rejects.toThrow(FeedError);
  });

  it('refuses malformed XML and documents that are not SIRI', async () => {
    await expect(siriVm('<Siri><unclosed>')).rejects.toThrow(FeedError);
    await expect(siriVm('<html></html>')).rejects.toThrow(FeedError);
  });
});

it('rejects null-island coordinates', async () => {
  expect(
    await gtfs(
      JSON.stringify({
        entity: [
          { id: 'v', vehicle: { position: { latitude: 0, longitude: 0 } } },
        ],
      })
    )
  ).toEqual([]);
});
