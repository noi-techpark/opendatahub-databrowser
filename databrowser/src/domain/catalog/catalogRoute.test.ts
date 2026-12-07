// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { App, createApp, defineComponent } from 'vue';
import { Router, createMemoryHistory, createRouter } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DatasetPage } from '../../routes';
import { useCatalogContextStore } from './catalogContextStore';
import { createLegacyRouteGuard } from './legacyRouteGuard';
import { openCatalogDataset } from './openCatalogDataset';
import { CatalogPage } from './routeNames';
import { DataService, CatalogDataset, CatalogDatasetSummary } from './types';

const api = vi.hoisted(() => ({
  fetchCatalogDataset: vi.fn(),
  fetchDataService: vi.fn(),
  fetchCollection: vi.fn(),
  loadCatalogDatasetSummaries: vi.fn(),
}));

vi.mock('./catalogApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./catalogApi')>()),
  ...api,
}));

const standard = (entity: string, name = 'opendatahub-content') => ({
  name,
  version: name === 'opendatahub-content' ? 'v1' : 'v2',
  entity,
});

const catalogDataset = (
  id: string,
  accessURL: string,
  options: Partial<CatalogDataset> = {}
): CatalogDataset => ({
  id,
  collectionId: id.split('.')[0],
  detail: { en: { title: id } },
  hasLanguage: ['en'],
  providers: [],
  standard: standard('ODHActivityPoi'),
  mediaType: 'application/json',
  nature: 'static',
  lifecycle: 'supported',
  accessURL,
  accessService: 'content-api',
  ...options,
});

const museums = catalogDataset(
  'museums.pois',
  'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?tagfilter=museums'
);
const everything = catalogDataset(
  'activities-and-pois.pois',
  'https://tourism.api.opendatahub.com/v1/ODHActivityPoi'
);
const parking = catalogDataset(
  'parking-stations.inventory',
  'https://mobility.api.opendatahub.com/v2/flat/ParkingStation',
  {
    standard: standard('ParkingStation', 'opendatahub-timeseries'),
    accessService: 'timeseries-api',
  }
);
const lifts = catalogDataset(
  'lifts.pois',
  'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?rawfilter=in(TagIds.%5B%5D,%27lifts%27)'
);
const all = [museums, everything, parking, lifts];

const toSummary = (value: CatalogDataset): CatalogDatasetSummary => ({
  id: value.id,
  collectionId: value.collectionId,
  title: { en: value.id },
  standard: value.standard,
  mediaType: value.mediaType,
  nature: value.nature,
  lifecycle: value.lifecycle,
  providers: value.providers,
  closed: false,
  accessURL: value.accessURL,
  health: 'reachable',
});

const dataServices: Record<string, DataService> = {
  'content-api': {
    id: 'content-api',
    endpointURL: 'https://tourism.api.opendatahub.com',
  },
  'timeseries-api': {
    id: 'timeseries-api',
    endpointURL: 'https://mobility.api.opendatahub.com',
  },
};

const page = defineComponent({ render: () => null });

const createTestRouter = () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/catalog/datasets/:catalogDatasetId',
        component: page,
        name: CatalogPage.TABLE,
      },
      {
        path: '/catalog/datasets/:catalogDatasetId/records/:recordId',
        component: page,
        name: CatalogPage.RECORD,
      },
      {
        path: '/dataset/table/:domain/:pathSegments+',
        component: page,
        name: DatasetPage.TABLE,
      },
      {
        path: '/dataset/detail/:domain/:pathSegments+/:id',
        component: page,
        name: DatasetPage.DETAIL,
      },
      {
        path: '/dataset/edit/:domain/:pathSegments+/:id',
        component: page,
        name: DatasetPage.EDIT,
      },
    ],
  });
  router.beforeEach(
    createLegacyRouteGuard({
      table: DatasetPage.TABLE,
      detail: DatasetPage.DETAIL,
      others: new Set([DatasetPage.EDIT]),
    })
  );
  return router;
};

// Every committed navigation, to tell a redirect from a plain visit
const recordNavigations = (router: Router) => {
  const visited: string[] = [];
  router.afterEach((to, _from, failure) => {
    if (failure == null) {
      visited.push(to.fullPath);
    }
  });
  return visited;
};

beforeEach(() => {
  vi.resetAllMocks();
  api.fetchCatalogDataset.mockImplementation(async (id: string) => {
    const found = all.find((value) => value.id === id);
    if (found == null) {
      throw new Error(`no ${id}`);
    }
    return found;
  });
  api.fetchDataService.mockImplementation(
    async (id: string) => dataServices[id]
  );
  api.fetchCollection.mockImplementation(async (id: string) => ({
    id,
    detail: {},
    hasLanguage: [],
    tags: [],
  }));
  api.loadCatalogDatasetSummaries.mockResolvedValue(all.map(toSummary));
});

describe('the catalog route', () => {
  const setup = async (path: string) => {
    const router = createTestRouter();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const app: App = createApp({ render: () => null })
      .use(createPinia())
      .use(router)
      .use(VueQueryPlugin, { queryClient });
    const visited = recordNavigations(router);
    await router.push(path);
    const store = app.runWithContext(() => useCatalogContextStore());
    return { router, queryClient, store, visited };
  };

  it('stays on the catalog route and fetches the dataset once', async () => {
    const { router, store, visited } = await setup(
      '/catalog/datasets/museums.pois?pagenumber=2'
    );

    await vi.waitFor(() => expect(store.target).toBeDefined());

    expect(store.target).toMatchObject({
      domain: 'tourism',
      pathSegments: ['v1', 'ODHActivityPoi'],
      query: { tagfilter: 'museums' },
    });
    expect(store.catalogDatasetId).toBe('museums.pois');
    expect(visited).toEqual(['/catalog/datasets/museums.pois?pagenumber=2']);
    expect(router.currentRoute.value.fullPath).toBe(
      '/catalog/datasets/museums.pois?pagenumber=2'
    );
    expect(api.fetchCatalogDataset).toHaveBeenCalledTimes(1);
    expect(api.fetchDataService).toHaveBeenCalledTimes(1);
    expect(api.loadCatalogDatasetSummaries).not.toHaveBeenCalled();
  });

  it('keeps the route while paging, filtering, switching language and opening a record', async () => {
    const { router, store, visited } = await setup(
      '/catalog/datasets/museums.pois'
    );
    await vi.waitFor(() => expect(store.target).toBeDefined());

    await router.push({ query: { pagenumber: '2' } });
    await router.push({ query: { pagenumber: '2', rawfilter: 'eq(A,b)' } });
    await router.push({ query: { language: 'de' } });
    await router.push({
      name: CatalogPage.RECORD,
      params: { catalogDatasetId: 'museums.pois', recordId: 'abc' },
    });
    await router.push({
      name: CatalogPage.TABLE,
      params: { catalogDatasetId: 'museums.pois' },
      query: { language: 'de' },
    });

    expect(visited.every((path) => path.startsWith('/catalog/datasets/'))).toBe(
      true
    );
    expect(store.recordId).toBeUndefined();
    expect(api.fetchCatalogDataset).toHaveBeenCalledTimes(1);
    expect(api.fetchDataService).toHaveBeenCalledTimes(1);
  });

  it('exposes the record of a record route', async () => {
    const { store } = await setup('/catalog/datasets/museums.pois/records/abc');
    expect(store.recordId).toBe('abc');
    expect(store.isCatalogRoute).toBe(true);
  });

  it('reuses what the selector requested when it opens a dataset', async () => {
    const { router, queryClient, store } = await setup(
      '/catalog/datasets/museums.pois'
    );
    await vi.waitFor(() => expect(store.target).toBeDefined());
    api.fetchCatalogDataset.mockClear();

    await openCatalogDataset(queryClient, router, 'parking-stations.inventory');
    await vi.waitFor(() => expect(store.target?.domain).toBe('mobility'));

    expect(router.currentRoute.value.fullPath).toBe(
      '/catalog/datasets/parking-stations.inventory'
    );
    expect(api.fetchCatalogDataset).toHaveBeenCalledTimes(1);

    // Switching back is answered from the cache
    api.fetchCatalogDataset.mockClear();
    api.fetchDataService.mockClear();
    await openCatalogDataset(queryClient, router, 'museums.pois');
    await vi.waitFor(() => expect(store.target?.domain).toBe('tourism'));
    expect(api.fetchCatalogDataset).not.toHaveBeenCalled();
    expect(api.fetchDataService).not.toHaveBeenCalled();
  });

  it('reports an unsupported standard as a target error', async () => {
    api.fetchCatalogDataset.mockResolvedValueOnce(
      catalogDataset('sta.epip', 'https://example.org/epip.zip', {
        standard: { name: 'netex-epip' },
        accessService: undefined,
      })
    );
    const { store } = await setup('/catalog/datasets/sta.epip');
    await vi.waitFor(() => expect(store.targetError).toBeDefined());
    expect(store.target).toBeUndefined();
    expect(store.isSettled).toBe(true);
  });
});

describe('legacy path routes', () => {
  const visit = async (path: string) => {
    const router = createTestRouter();
    const visited = recordNavigations(router);
    await router.push(path);
    return { router, visited };
  };

  it('map a table route to its dataset in one navigation, splitting off the fixed query', async () => {
    const { router, visited } = await visit(
      '/dataset/table/tourism/v1/ODHActivityPoi?tagfilter=museums&pagenumber=2&language=de'
    );
    expect(router.currentRoute.value.name).toBe(CatalogPage.TABLE);
    expect(router.currentRoute.value.fullPath).toBe(
      '/catalog/datasets/museums.pois?pagenumber=2&language=de'
    );
    expect(visited).toEqual([router.currentRoute.value.fullPath]);
  });

  it('map a detail route to the record route of its dataset', async () => {
    const { router } = await visit(
      '/dataset/detail/tourism/v1/ODHActivityPoi/abc?tagfilter=museums'
    );
    expect(router.currentRoute.value.fullPath).toBe(
      '/catalog/datasets/museums.pois/records/abc'
    );
  });

  it('map a mobility table route by its path', async () => {
    const { router } = await visit(
      '/dataset/table/mobility/v2/flat/ParkingStation?limit=20'
    );
    expect(router.currentRoute.value.fullPath).toBe(
      '/catalog/datasets/parking-stations.inventory?limit=20'
    );
  });

  it('go to the catalog route of a catalogDatasetId they carry, without a lookup', async () => {
    const { router } = await visit(
      '/dataset/table/tourism/v1/ODHActivityPoi?tagfilter=museums&catalogDatasetId=museums.pois'
    );
    expect(router.currentRoute.value.fullPath).toBe(
      '/catalog/datasets/museums.pois?tagfilter=museums'
    );
    expect(api.loadCatalogDatasetSummaries).not.toHaveBeenCalled();
  });

  it('stay legacy routes when the path is unknown', async () => {
    const { router } = await visit('/dataset/table/tourism/v1/Article');
    expect(router.currentRoute.value.name).toBe(DatasetPage.TABLE);
  });

  it('stay legacy routes when two datasets match equally', async () => {
    api.loadCatalogDatasetSummaries.mockResolvedValue([
      toSummary(museums),
      toSummary(
        catalogDataset(
          'museums-copy.pois',
          'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?tagfilter=museums'
        )
      ),
    ]);
    const { router } = await visit(
      '/dataset/table/tourism/v1/ODHActivityPoi?tagfilter=museums'
    );
    expect(router.currentRoute.value.name).toBe(DatasetPage.TABLE);
  });

  it('stay legacy routes when the URL changed what the dataset fixes', async () => {
    const { router } = await visit(
      '/dataset/table/tourism/v1/ODHActivityPoi?tagfilter=somethingelse'
    );
    expect(router.currentRoute.value.name).toBe(DatasetPage.TABLE);
    expect(router.currentRoute.value.query.tagfilter).toBe('somethingelse');
  });

  it('stay legacy routes while the catalog cannot be reached', async () => {
    api.loadCatalogDatasetSummaries.mockRejectedValue(new Error('offline'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { router } = await visit(
      '/dataset/table/tourism/v1/ODHActivityPoi?tagfilter=museums'
    );
    expect(router.currentRoute.value.name).toBe(DatasetPage.TABLE);
    warn.mockRestore();
  });

  it('keep a user rawfilter in the query of the dataset the other keys select', async () => {
    const { router, visited } = await visit(
      '/dataset/table/tourism/v1/ODHActivityPoi?tagfilter=museums&rawfilter=eq(Active,true)'
    );
    expect(router.currentRoute.value.name).toBe(CatalogPage.TABLE);
    expect(router.currentRoute.value.params.catalogDatasetId).toBe(
      'museums.pois'
    );
    expect(router.currentRoute.value.query).toEqual({
      rawfilter: 'eq(Active,true)',
    });
    expect(visited).toEqual([router.currentRoute.value.fullPath]);
  });

  it('send the unfiltered dataset the user rawfilter', async () => {
    const { router } = await visit(
      '/dataset/table/tourism/v1/ODHActivityPoi?rawfilter=eq(Active,true)&pagenumber=2'
    );
    expect(router.currentRoute.value.params.catalogDatasetId).toBe(
      'activities-and-pois.pois'
    );
    expect(router.currentRoute.value.query).toEqual({
      rawfilter: 'eq(Active,true)',
      pagenumber: '2',
    });
  });

  it('drop a rawfilter that is the fixed one of the dataset, however it is encoded', async () => {
    const encodings = [
      "in(TagIds.[],'lifts')",
      'in(TagIds.%5B%5D,%27lifts%27)',
      "in(TagIds.[], 'lifts')",
      "in(TagIds.[],+'lifts')",
      "in(TagIds.[],%20'lifts')",
    ];
    for (const encoded of encodings) {
      const { router } = await visit(
        `/dataset/table/tourism/v1/ODHActivityPoi?rawfilter=${encoded}`
      );
      expect(router.currentRoute.value.fullPath).toBe(
        '/catalog/datasets/lifts.pois'
      );
    }
  });

  it('keep a user rawfilter whose spaces are encoded either way', async () => {
    for (const encoded of ['eq(Active,+true)', 'eq(Active,%20true)']) {
      const { router } = await visit(
        `/dataset/table/tourism/v1/ODHActivityPoi?rawfilter=${encoded}`
      );
      expect(router.currentRoute.value.params.catalogDatasetId).toBe(
        'activities-and-pois.pois'
      );
      expect(router.currentRoute.value.query.rawfilter).toBe(
        'eq(Active, true)'
      );
    }
  });

  it('stay legacy routes when a fixed rawfilter meets another dataset tagfilter', async () => {
    const { router } = await visit(
      "/dataset/table/tourism/v1/ODHActivityPoi?tagfilter=museums&rawfilter=in(TagIds.[],'lifts')"
    );
    expect(router.currentRoute.value.name).toBe(DatasetPage.TABLE);
  });

  it('map a detail route that carries a user rawfilter, keeping it', async () => {
    const { router } = await visit(
      '/dataset/detail/tourism/v1/ODHActivityPoi/abc?tagfilter=museums&rawfilter=eq(Active,true)'
    );
    expect(router.currentRoute.value.name).toBe(CatalogPage.RECORD);
    expect(router.currentRoute.value.params).toMatchObject({
      catalogDatasetId: 'museums.pois',
      recordId: 'abc',
    });
    expect(router.currentRoute.value.query).toEqual({
      rawfilter: 'eq(Active,true)',
    });
  });

  it('keep the edit route and give it the dataset in its query', async () => {
    const { router } = await visit(
      '/dataset/edit/tourism/v1/ODHActivityPoi/abc?tagfilter=museums'
    );
    expect(router.currentRoute.value.name).toBe(DatasetPage.EDIT);
    expect(router.currentRoute.value.query.catalogDatasetId).toBe(
      'museums.pois'
    );
  });
});
