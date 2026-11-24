// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import Fuse from 'fuse.js';

export interface Searchable {
  id: string;
  name: string;
  children: { id: string; name: string }[];
}

// The databrowser's selector search: Fuse over names and children names, threshold 0.3.
// A parent stays when it matches itself or any child; its children are then narrowed to the matches.
export function searchItems<T extends Searchable>(
  items: T[],
  term: string
): T[] {
  const query = term.trim();
  if (!query) return items;
  const flat = items.flatMap((item) => [item, ...item.children]);
  const fuse = new Fuse(flat, { keys: ['name'], threshold: 0.3 });
  const hits = new Set(fuse.search(query).map((hit) => hit.item.id));
  return items
    .filter(
      (item) =>
        hits.has(item.id) || item.children.some((child) => hits.has(child.id))
    )
    .map((item) =>
      hits.has(item.id)
        ? item
        : { ...item, children: item.children.filter((c) => hits.has(c.id)) }
    );
}
