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
import { loadCatalogDatasetSummaries } from './catalogApi';
import { sameQueryValue } from './catalogDatasetLookup';
import { catalogDatasetIdQueryKey } from './routeKeys';
import { CatalogPage } from './routeNames';
import { CatalogDatasetSummary } from './types';

// Bookmarks made before the catalog integration must keep opening the same
// view. The corpus holds one real old URL per line with the outcome its
// meaning demands: a redirect to the catalog dataset (table, detail),
// the same route with the dataset in its query (edit, raw, new), or the
// legacy route untouched. To add a URL, append it to
// __fixtures__/legacyUrls.json with its source and its expected outcome.

vi.mock('./catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./catalogApi')>()),
  loadCatalogDatasetSummaries: vi.fn(),
}));

type Kind = 'table' | 'detail' | 'edit' | 'raw' | 'new';
type Query = Record<string, string | string[]>;

type Expectation =
  | { to: 'legacy' }
  | {
      to: 'catalog';
      catalogDatasetId: string;
      recordId?: string;
      query: Query;
      hash: string;
    }
  | { to: 'edit'; catalogDatasetId: string; query: Query; hash: string };

interface LegacyUrl {
  kind: Kind;
  url: string;
  source: string;
  expect: Expectation;
}

const readJson = <T>(...segments: string[]): T =>
  JSON.parse(readFileSync(resolve(__dirname, ...segments), 'utf8')) as T;

const corpus = readJson<LegacyUrl[]>('__fixtures__/legacyUrls.json');
const catalogDatasets = readJson<{ items: CatalogDatasetSummary[] }>(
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

const lookup = vi.mocked(loadCatalogDatasetSummaries);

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
      ? { catalogDatasetId: want.catalogDatasetId }
      : { catalogDatasetId: want.catalogDatasetId, recordId: want.recordId };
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

  it('only expects datasets the catalog snapshot has', () => {
    const known = new Set(catalogDatasets.map(({ id }) => id));
    const unknown = corpus.flatMap(({ expect: want }) =>
      want.to !== 'legacy' && !known.has(want.catalogDatasetId)
        ? [want.catalogDatasetId]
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
      Object.entries(query).filter(([key]) => key !== catalogDatasetIdQueryKey)
    ) as Partial<T>;
  const byId = new Map(catalogDatasets.map((d) => [d.id, d]));

  it.each(corpus.filter(({ expect: want }) => want.to !== 'legacy'))(
    '$kind $url',
    ({ url, expect: want }) => {
      if (want.to === 'legacy') return;
      const old = router.resolve(url);
      const catalogDataset = byId.get(want.catalogDatasetId);
      expect(catalogDataset).toBeDefined();
      const preset = old.query[catalogDatasetIdQueryKey];

      // A dataset named in the query is taken as it is: no lookup, so
      // no path or fixed query to derive. A redirect drops the key from the
      // query, an edit route stays as it is
      if (preset != null && preset !== '') {
        expect(preset).toBe(want.catalogDatasetId);
        const rest = withoutId(old.query);
        expect(want.query).toEqual(want.to === 'edit' ? old.query : rest);
        return;
      }

      const expected = withoutId(want.query);
      const access = computeAccessLocation(catalogDataset!.accessURL);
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
    lookup.mockResolvedValue(catalogDatasets);
  });

  it.each(corpus)('$kind $url', expectOutcome);
});

describe.each([
  ['unreachable', () => lookup.mockRejectedValue(new Error('network down'))],
  ['answering no dataset', () => lookup.mockResolvedValue([])],
])('a legacy URL with the catalog %s', (_, arrange) => {
  beforeEach(() => {
    arrange();
  });

  it.each(corpus.map(staysLegacy))('$kind $url', expectOutcome);
});

describe('a legacy URL that two datasets fit equally', () => {
  const twinned = ['municipalities.idm', 'wine-awards.suedtirolwein'];
  const twins = catalogDatasets
    .filter(({ id }) => twinned.includes(id))
    .map((catalogDataset) => ({
      ...catalogDataset,
      id: `${catalogDataset.id}-twin`,
    }));

  beforeEach(() => {
    lookup.mockResolvedValue([...catalogDatasets, ...twins]);
  });

  it('twins every dataset it names', () => {
    expect(twins).toHaveLength(twinned.length);
  });

  it.each(
    corpus.map((entry) =>
      entry.expect.to !== 'legacy' &&
      twinned.includes(entry.expect.catalogDatasetId)
        ? staysLegacy(entry)
        : entry
    )
  )('$kind $url', expectOutcome);
});

describe('a legacy URL of a domain the catalog has no adapter for', () => {
  beforeEach(() => {
    lookup.mockResolvedValue(catalogDatasets);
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
