// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { dayIn } from './serviceDay';

describe('the day of a moment', () => {
  const at = new Date('2026-11-30T23:30:00Z');

  it.each([
    ['Europe/Rome', '2026-12-01'],
    ['America/New_York', '2026-11-30'],
  ])('in %s is %s', (timezone, day) => {
    expect(dayIn(timezone, at)).toBe(day);
  });
});
