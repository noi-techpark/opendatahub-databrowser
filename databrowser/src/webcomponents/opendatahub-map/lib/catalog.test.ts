// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';
import { CatalogClient, CatalogError } from './catalog';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe('CatalogClient', () => {
  it('appends /v1 once and reads every page of collections', async () => {
    const urls: string[] = [];
    const fetcher = vi.fn(async (url: string) => {
      urls.push(url);
      return url.includes('pagenumber=2')
        ? json({ items: [{ id: 'b' }], pagenumber: 2, totalPages: 2 })
        : json({ items: [{ id: 'a' }], pagenumber: 1, totalPages: 2 });
    });
    const client = new CatalogClient('http://catalog.test/', fetcher);
    const items = await client.collections();
    expect(items.map((item) => item.id)).toEqual(['a', 'b']);
    expect(urls).toEqual([
      'http://catalog.test/v1/collections?pagenumber=1&pagesize=200',
      'http://catalog.test/v1/collections?pagenumber=2&pagesize=200',
    ]);
    expect(new CatalogClient('http://catalog.test/v1', fetcher)['base']).toBe(
      'http://catalog.test/v1'
    );
  });

  it('caches successful reads and retries failed ones', async () => {
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return calls === 1 ? json({}, 503) : json({ id: 'museums' });
    };
    const client = new CatalogClient('http://c.test', fetcher);
    await expect(client.collection('museums')).rejects.toBeInstanceOf(
      CatalogError
    );
    await client.collection('museums');
    await client.collection('museums');
    expect(calls).toBe(2);
  });

  it('encodes ids and reads tools', async () => {
    const urls: string[] = [];
    const client = new CatalogClient('http://c.test', async (url) => {
      urls.push(url);
      return json({ items: [{ id: 'databrowser' }] });
    });
    await client.dataset('a.b/c');
    expect(urls[0]).toContain('/datasets/a.b%2Fc');
    expect(await client.tools()).toEqual([{ id: 'databrowser' }]);
  });

  it('reports network errors as CatalogError', async () => {
    const client = new CatalogClient('http://c.test', async () => {
      throw new Error('offline');
    });
    await expect(client.tools()).rejects.toMatchObject({ message: 'offline' });
  });
});
