// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { searchItems } from './search';

const items = [
  {
    id: 'parking-stations',
    name: 'Parking stations',
    children: [
      { id: 'parking-stations.inventory', name: 'Inventory' },
      { id: 'parking-stations.facilities', name: 'Facilities' },
    ],
  },
  { id: 'museums', name: 'Museums', children: [] },
];

describe('searchItems', () => {
  it('returns everything for an empty term', () => {
    expect(searchItems(items, '  ')).toBe(items);
  });

  it('keeps a parent whose name matches', () => {
    expect(searchItems(items, 'museum').map((item) => item.id)).toEqual([
      'museums',
    ]);
  });

  it('keeps a parent for a child match and narrows its children', () => {
    const result = searchItems(items, 'facilities');
    expect(result.map((item) => item.id)).toEqual(['parking-stations']);
    expect(result[0]?.children.map((child) => child.id)).toEqual([
      'parking-stations.facilities',
    ]);
  });

  it('returns nothing when nothing matches', () => {
    expect(searchItems(items, 'zzzzzz')).toEqual([]);
  });
});
