// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import { liveFeed } from './liveFeed';

const vehicle = {
  nature: 'realtime' as const,
  mediaType: 'application/json',
  standard: { name: 'gtfs-rt', entity: 'VehiclePosition' },
  accessURL: 'https://example.org/feed',
};

it('reads GTFS-RT vehicle positions as JSON', () => {
  expect(liveFeed(vehicle)?.kind).toBe('gtfs-rt-json');
});

it('reads SIRI vehicle monitoring as XML', () => {
  expect(
    liveFeed({
      ...vehicle,
      standard: { name: 'siri', entity: 'VM' },
      mediaType: 'text/xml',
    })?.kind
  ).toBe('siri-vm-xml');
});

it('has no live feed for other GTFS-RT entities', () => {
  expect(
    liveFeed({
      ...vehicle,
      standard: { name: 'gtfs-rt', entity: 'TripUpdate' },
    })
  ).toBeUndefined();
});

it('has no live feed for a format the browser cannot read', () => {
  expect(
    liveFeed({ ...vehicle, mediaType: 'application/protobuf' })
  ).toBeUndefined();
});

it('has no live feed for a static distribution', () => {
  expect(liveFeed({ ...vehicle, nature: 'static' })).toBeUndefined();
});
