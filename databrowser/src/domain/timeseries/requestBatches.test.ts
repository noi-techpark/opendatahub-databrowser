// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { chunkRequests, createLimiter } from './requestBatches';

const urlOf = (part: readonly string[]) => `/x?in=${part.join(',')}`;

describe('chunkRequests', () => {
  it('fills each request up to the number of items', () => {
    const items = Array.from({ length: 60 }, (_, i) => `s${i}`);
    expect(
      chunkRequests(items, urlOf, { maxItems: 25, maxUrlLength: 10_000 }).map(
        (part) => part.length
      )
    ).toEqual([25, 25, 10]);
  });

  it('splits a request whose address would pass the length', () => {
    const items = Array.from({ length: 10 }, (_, i) => `station-${i}`);
    const parts = chunkRequests(items, urlOf, {
      maxItems: 25,
      maxUrlLength: 40,
    });
    expect(parts.every((part) => urlOf(part).length <= 40)).toBe(true);
    expect(parts.flat()).toEqual(items);
    expect(parts.length).toBeGreaterThan(1);
  });

  it('asks an item alone when even its own address is long', () => {
    expect(
      chunkRequests(['a-very-long-code'], urlOf, {
        maxItems: 25,
        maxUrlLength: 5,
      })
    ).toEqual([['a-very-long-code']]);
  });
});

describe('createLimiter', () => {
  it('runs at most so many tasks at once, the others in order', async () => {
    const limit = createLimiter(2);
    let running = 0;
    let most = 0;
    const done: number[] = [];
    const task = (n: number) => async () => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((r) => setTimeout(r, 5));
      running -= 1;
      done.push(n);
      return n;
    };
    const results = await Promise.all(
      [1, 2, 3, 4, 5].map((n) => limit(task(n)))
    );
    expect(results).toEqual([1, 2, 3, 4, 5]);
    expect(most).toBe(2);
    expect(done).toHaveLength(5);
  });

  it('goes on after a task fails', async () => {
    const limit = createLimiter(1);
    await expect(limit(() => Promise.reject(new Error('no')))).rejects.toThrow(
      'no'
    );
    await expect(limit(() => Promise.resolve(7))).resolves.toBe(7);
  });
});
