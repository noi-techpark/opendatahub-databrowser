// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import { liveFeed } from './distributionLiveFeed';

const vehicle = {
  nature: 'realtime' as const,
  mediaType: 'application/json',
  standard: { name: 'gtfs-rt', entity: 'VehiclePosition' },
  accessURL: 'https://example.org/feed',
};

it('reads GTFS-RT vehicle positions as JSON', () => {
  expect(liveFeed(vehicle)).toEqual({
    url: 'https://example.org/feed',
    kind: 'gtfs-rt-json',
  });
});

it('reads SIRI vehicle monitoring as XML', () => {
  expect(
    liveFeed({
      ...vehicle,
      standard: { name: 'siri', entity: 'VM' },
      mediaType: 'application/xml',
    })?.kind
  ).toBe('siri-vm-xml');
});

it('has no live feed for a row that declares none', () => {
  expect(
    liveFeed({
      ...vehicle,
      standard: { name: 'gtfs-rt', entity: 'TripUpdate' },
    })
  ).toBeUndefined();
  expect(
    liveFeed({ ...vehicle, mediaType: 'application/x-protobuf' })
  ).toBeUndefined();
});

it('has no live feed for a static distribution', () => {
  expect(liveFeed({ ...vehicle, nature: 'static' })).toBeUndefined();
});

it('has no live feed for an access URL the browser cannot read', () => {
  expect(
    liveFeed({ ...vehicle, accessURL: 'ftp://example.org/feed' })
  ).toBeUndefined();
});
