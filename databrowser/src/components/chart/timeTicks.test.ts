// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { timeTicks } from './timeTicks';

// Each test file runs in its own process, so the zone set here stays here.
// Node reads TZ again on every assignment
const originalZone = process.env.TZ;
const useZone = (zone: string) => {
  process.env.TZ = zone;
};
beforeEach(() => useZone('Europe/Rome'));
afterEach(() => {
  process.env.TZ = originalZone;
});

const labels = (from: string, to: string, widthPx: number) =>
  timeTicks({ from: Date.parse(from), to: Date.parse(to) }, widthPx).map(
    (tick) => (tick.major ? `[${tick.label}]` : tick.label)
  );

describe('timeTicks', () => {
  it('puts two hour ticks on a day, with the date at midnight', () => {
    expect(
      labels('2026-11-24T11:37:00Z', '2026-11-25T11:37:00Z', 1380)
    ).toEqual([
      '14:00',
      '16:00',
      '18:00',
      '20:00',
      '22:00',
      '[25.11]',
      '02:00',
      '04:00',
      '06:00',
      '08:00',
      '10:00',
      '12:00',
    ]);
  });

  it('steps by minutes on a short range', () => {
    const ticks = labels('2026-11-24T10:00:00Z', '2026-11-24T12:00:00Z', 800);
    expect(ticks).toHaveLength(13);
    expect(ticks.slice(0, 4)).toEqual(['11:00', '11:10', '11:20', '11:30']);
    expect(
      labels('2026-11-24T10:00:00Z', '2026-11-24T10:30:00Z', 800).slice(0, 3)
    ).toEqual(['11:00', '11:05', '11:10']);
  });

  it('labels the hour repeated in autumn once', () => {
    expect(labels('2026-10-24T22:00:00Z', '2026-10-25T06:00:00Z', 800)).toEqual(
      ['[25.10]', '01:00', '02:00', '03:00', '04:00', '05:00', '06:00', '07:00']
    );
  });

  it('skips the hour lost in spring', () => {
    expect(labels('2026-03-28T23:00:00Z', '2026-03-29T05:00:00Z', 600)).toEqual(
      ['[29.03]', '01:00', '03:00', '04:00', '05:00', '06:00', '07:00']
    );
  });

  it('dates a day whose midnight does not exist at its first hour', () => {
    useZone('America/Santiago');
    expect(labels('2026-09-05T22:00:00Z', '2026-09-06T16:00:00Z', 400)).toEqual(
      ['18:00', '21:00', '[06.09]', '03:00', '06:00', '09:00', '12:00']
    );
  });

  it('switches to midnights for ranges of several days', () => {
    expect(labels('2026-11-20T11:37:00Z', '2026-11-25T11:37:00Z', 320)).toEqual(
      ['[21.11]', '[22.11]', '[23.11]', '[24.11]', '[25.11]']
    );
    expect(labels('2026-11-20T11:37:00Z', '2026-11-25T11:37:00Z', 200)).toEqual(
      ['[21.11]', '[23.11]', '[25.11]']
    );
  });

  it('has no ticks for an empty range or no width', () => {
    expect(labels('2026-11-24T10:00:00Z', '2026-11-24T10:00:00Z', 800)).toEqual(
      []
    );
    expect(labels('2026-11-24T10:00:00Z', '2026-11-25T10:00:00Z', 0)).toEqual(
      []
    );
  });
});
