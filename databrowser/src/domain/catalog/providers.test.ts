// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { providerNamesOf } from './providers';

describe('providerNamesOf', () => {
  it('names the entries that have a provider, registered or free text', () => {
    expect(
      providerNamesOf([
        {
          provider: { id: 'noi-techpark', name: 'NOI Techpark' },
          closed: false,
        },
        { provider: { name: 'Free text' }, closed: true },
      ])
    ).toEqual(['NOI Techpark', 'Free text']);
  });

  it('skips an entry without a provider', () => {
    expect(
      providerNamesOf([
        { technicalProvider: { name: 'NOI Techpark' }, closed: false },
      ])
    ).toEqual([]);
  });
});
