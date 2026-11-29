// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RouteLocationNormalizedLoaded } from 'vue-router';
import { DatasetPage, router } from '../../routes';
import { computeRouteDomain } from '../datasets/location/routeDomain';
import { computeRoutePath } from '../datasets/location/routePath';
import { computeAccessLocation } from './accessLocation';
import { adapterForDomain } from './adapters';
import { loadDistributionSummaries } from './catalogApi';
import { sameQueryValue } from './distributionLookup';
import { distributionIdQueryKey } from './routeKeys';
import { CatalogPage } from './routeNames';
import { DistributionSummary } from './types';

// Bookmarks made before the catalog integration must keep opening the same
// view. The corpus holds one real old URL per line with the outcome its
// meaning demands: a redirect to the catalog distribution (table, detail),
// the same route with the distribution in its query (edit, raw, new), or the
// legacy route untouched. To add a URL, append it to
// __fixtures__/legacyUrls.json with its source and its expected outcome.

vi.mock('./catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./catalogApi')>()),
  loadDistributionSummaries: vi.fn(),
}));

type Kind = 'table' | 'detail' | 'edit' | 'raw' | 'new';
type Query = Record<string, string | string[]>;

type Expectation =
  | { to: 'legacy' }
  | {
      to: 'catalog';
      distributionId: string;
      recordId?: string;
      query: Query;
      hash: string;
    }
  | { to: 'edit'; distributionId: string; query: Query; hash: string };

interface LegacyUrl {
  kind: Kind;
  url: string;
  source: string;
  expect: Expectation;
}

const readJson = <T>(...segments: string[]): T =>
  JSON.parse(readFileSync(resolve(__dirname, ...segments), 'utf8')) as T;

const corpus = readJson<LegacyUrl[]>('__fixtures__/legacyUrls.json');
const distributions = readJson<{ items: DistributionSummary[] }>(
  './__fixtures__/legacyUrls.catalog.json'
).items;

const legacyRouteName: Record<Kind, string> = {
  table: DatasetPage.TABLE,
  detail: DatasetPage.DETAIL,
  edit: DatasetPage.EDIT,
  raw: DatasetPage.RAW,
  new: DatasetPage.NEW,
};

const catalogRouteName: Partial<Record<Kind, string>> = {
  table: CatalogPage.TABLE,
  detail: CatalogPage.RECORD,
};

const lookup = vi.mocked(loadDistributionSummaries);

const open = async (url: string) => {
  await router.push('/about');
  await router.push(url);
  const { name, params, query, hash } = router.currentRoute.value;
  return { name, params, query, hash };
};

const expectOutcome = async ({ kind, url, expect: want }: LegacyUrl) => {
  const old = router.resolve(url);
  const got = await open(url);

  if (want.to === 'legacy') {
    expect(got).toEqual({
      name: legacyRouteName[kind],
      params: old.params,
      query: old.query,
      hash: old.hash,
    });
    return;
  }
  if (want.to === 'edit') {
    expect(got).toEqual({
      name: legacyRouteName[kind],
      params: old.params,
      query: want.query,
      hash: want.hash,
    });
    return;
  }
  const params =
    want.recordId == null
      ? { distributionId: want.distributionId }
      : { distributionId: want.distributionId, recordId: want.recordId };
  expect(got).toEqual({
    name: catalogRouteName[kind],
    params,
    query: want.query,
    hash: want.hash,
  });
};

const staysLegacy = (entry: LegacyUrl): LegacyUrl => ({
  ...entry,
  expect: { to: 'legacy' },
});

beforeAll(() => {
  // The page components are not part of the redirect decision
  const stub = { render: () => null };
  for (const record of router.getRoutes()) {
    for (const key of Object.keys(record.components ?? {})) {
      record.components![key] = stub;
    }
  }
});

beforeEach(() => {
  lookup.mockReset();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'debug').mockImplementation(() => undefined);
});

describe('the corpus of legacy URLs', () => {
  const count = (kind: Kind) => corpus.filter((e) => e.kind === kind).length;

  it('holds URLs of every kind, each with a source', () => {
    expect(count('table')).toBeGreaterThanOrEqual(100);
    expect(count('detail')).toBeGreaterThanOrEqual(80);
    expect(count('edit')).toBeGreaterThanOrEqual(80);
    expect(count('raw')).toBeGreaterThanOrEqual(3);
    expect(count('new')).toBeGreaterThanOrEqual(4);
    expect(corpus.every((entry) => entry.source.trim() !== '')).toBe(true);
  });

  it('lists every URL once', () => {
    const urls = corpus.map((entry) => entry.url);
    expect(urls.filter((url, i) => urls.indexOf(url) !== i)).toEqual([]);
  });

  it('only expects distributions the catalog snapshot has', () => {
    const known = new Set(distributions.map(({ id }) => id));
    const unknown = corpus.flatMap(({ expect: want }) =>
      want.to !== 'legacy' && !known.has(want.distributionId)
        ? [want.distributionId]
        : []
    );
    expect(unknown).toEqual([]);
  });

  it('covers every redirect target and every legacy outcome', () => {
    const outcomes = new Set(corpus.map(({ expect: want }) => want.to));
    expect([...outcomes].sort()).toEqual(['catalog', 'edit', 'legacy']);
  });
});

describe('the expectations of the corpus, derived from the old URL', () => {
  const withoutId = <T extends object>(query: T) =>
    Object.fromEntries(
      Object.entries(query).filter(([key]) => key !== distributionIdQueryKey)
    ) as Partial<T>;
  const byId = new Map(distributions.map((d) => [d.id, d]));

  it.each(corpus.filter(({ expect: want }) => want.to !== 'legacy'))(
    '$kind $url',
    ({ url, expect: want }) => {
      if (want.to === 'legacy') return;
      const old = router.resolve(url);
      const distribution = byId.get(want.distributionId);
      expect(distribution).toBeDefined();
      const preset = old.query[distributionIdQueryKey];

      // A distribution named in the query is taken as it is: no lookup, so
      // no path or fixed query to derive. A redirect drops the key from the
      // query, an edit route stays as it is
      if (preset != null && preset !== '') {
        expect(preset).toBe(want.distributionId);
        const rest = withoutId(old.query);
        expect(want.query).toEqual(want.to === 'edit' ? old.query : rest);
        return;
      }

      const expected = withoutId(want.query);
      const access = computeAccessLocation(distribution!.accessURL);
      expect(access.pathSegments.join('/')).toBe(
        computeRoutePath(old as RouteLocationNormalizedLoaded).join('/')
      );

      const merged = { ...expected, ...access.query };
      const filterKeys =
        adapterForDomain(
          computeRouteDomain(old as RouteLocationNormalizedLoaded)
        )?.combinableParameters ?? [];
      const keys = new Set([...Object.keys(old.query), ...Object.keys(merged)]);
      const differing = [...keys].filter(
        (key) =>
          !sameQueryValue(
            old.query[key],
            merged[key] ?? [],
            filterKeys.includes(key) && !Array.isArray(merged[key])
          )
      );
      expect(differing).toEqual([]);
    }
  );
});

describe('a legacy URL with the catalog answering', () => {
  beforeEach(() => {
    lookup.mockResolvedValue(distributions);
  });

  it.each(corpus)('$kind $url', expectOutcome);
});

describe.each([
  ['unreachable', () => lookup.mockRejectedValue(new Error('network down'))],
  ['answering no distribution', () => lookup.mockResolvedValue([])],
])('a legacy URL with the catalog %s', (_, arrange) => {
  beforeEach(() => {
    arrange();
  });

  it.each(corpus.map(staysLegacy))('$kind $url', expectOutcome);
});

describe('a legacy URL that two distributions fit equally', () => {
  const twinned = ['municipalities.idm', 'wine-awards.suedtirolwein'];
  const twins = distributions
    .filter(({ id }) => twinned.includes(id))
    .map((distribution) => ({
      ...distribution,
      id: `${distribution.id}-twin`,
    }));

  beforeEach(() => {
    lookup.mockResolvedValue([...distributions, ...twins]);
  });

  it('twins every distribution it names', () => {
    expect(twins).toHaveLength(twinned.length);
  });

  it.each(
    corpus.map((entry) =>
      entry.expect.to !== 'legacy' &&
      twinned.includes(entry.expect.distributionId)
        ? staysLegacy(entry)
        : entry
    )
  )('$kind $url', expectOutcome);
});

describe('a legacy URL of a domain the catalog has no adapter for', () => {
  beforeEach(() => {
    lookup.mockResolvedValue(distributions);
  });

  const unknownDomain: LegacyUrl[] = [
    ['table', '/dataset/table/transport/v1/Accommodation?pagesize=25#top'],
    ['detail', '/dataset/detail/transport/v1/Accommodation/abc?language=de'],
    ['edit', '/dataset/edit/transport/v1/Accommodation/abc'],
  ].map(([kind, url]) => ({
    kind: kind as Kind,
    url,
    source: 'a domain that is neither tourism nor mobility',
    expect: { to: 'legacy' },
  }));

  it.each(unknownDomain)('$kind $url', expectOutcome);
});
