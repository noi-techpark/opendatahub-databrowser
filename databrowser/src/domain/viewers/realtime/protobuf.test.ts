// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gtfsRtFeed } from './gtfsRt';
import { readProtobufStream } from './protobuf';

const fixture = (name: string) =>
  readFileSync(resolve(`src/domain/viewers/realtime/__fixtures__/${name}`));

// The bytes in pieces of 7, so fields and varints are cut
function stream(bytes: Uint8Array) {
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.length) return controller.close();
      controller.enqueue(bytes.slice(offset, offset + 7));
      offset += 7;
    },
  });
}

describe('readProtobufStream', () => {
  it('decodes recorded entities across chunk boundaries', async () => {
    const feed = await readProtobufStream(
      stream(fixture('sta-gtfs-rt-vehicle-positions.pb'))
    );
    expect(feed.header.gtfs_realtime_version).toBe('2.0');
    expect(feed.entity).toHaveLength(3);
    expect(feed.entity[0]).toHaveProperty('vehicle.position');
  });

  it('reports a truncated feed', async () => {
    await expect(
      readProtobufStream(
        stream(fixture('sta-gtfs-rt-vehicle-positions.pb').subarray(0, -1))
      )
    ).rejects.toMatchObject({ reason: 'format' });
  });

  it('gives the field names and value forms of the JSON feed', async () => {
    const feed = gtfsRtFeed(
      await readProtobufStream(stream(fixture('sta-gtfs-rt-trip-updates.pb')))
    );
    expect(feed.timestamp).toBeGreaterThan(1.7e12);
    expect(feed.trips).toHaveLength(2);
    expect(feed.trips[0].stops.length).toBeGreaterThan(0);
    expect(feed.trips[0].routeId).toBeTruthy();
  });

  it('reads the translations of recorded alerts', async () => {
    const feed = gtfsRtFeed(
      await readProtobufStream(stream(fixture('sta-gtfs-rt-service-alerts.pb')))
    );
    expect(feed.alerts).toHaveLength(2);
    expect(Object.keys(feed.alerts[0].header).length).toBeGreaterThan(0);
  });
});
