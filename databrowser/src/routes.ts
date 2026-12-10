// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createRouter, createWebHistory } from 'vue-router';
import { catalogCollectionUrl } from './domain/catalog/catalogApi';
import { createLegacyRouteGuard } from './domain/catalog/legacyRouteGuard';
import { CatalogPage } from './domain/catalog/routeNames';
import { ViewKey } from './domain/datasets/config/types';
import { HomePageName } from './domain/home/homeRoute';
import { ChartsPageName } from './domain/timeseries/chartsRoute';

export const DatasetPage: Record<Uppercase<ViewKey>, string> = {
  DETAIL: 'DatasetDetailPage',
  EDIT: 'DatasetEditPage',
  NEW: 'DatasetNewPage',
  RAW: 'DatasetRawPage',
  TABLE: 'DatasetTablePage',
} as const;

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/about',
      component: () => import('./pages/AboutPage.vue'),
    },
    {
      path: '/dataset/detail/:domain/:pathSegments+/:id',
      component: () => import('./pages/datasets/DatasetDetailPage.vue'),
      name: DatasetPage.DETAIL,
      meta: { page: 'record' },
    },
    {
      path: '/dataset/edit/:domain/:pathSegments+/:id',
      component: () => import('./pages/datasets/DatasetEditPage.vue'),
      name: DatasetPage.EDIT,
      meta: { page: 'record' },
    },
    {
      path: '/dataset/new/:domain/:pathSegments+',
      component: () => import('./pages/datasets/DatasetNewPage.vue'),
      name: DatasetPage.NEW,
      meta: { page: 'record' },
    },
    {
      path: '/dataset/raw/:domain/:pathSegments+/:id',
      component: () => import('./pages/datasets/DatasetRawPage.vue'),
      name: DatasetPage.RAW,
      meta: { page: 'record' },
    },
    {
      path: '/dataset/table/:domain/:pathSegments+',
      component: () => import('./pages/datasets/DatasetTablePage.vue'),
      name: DatasetPage.TABLE,
      meta: { page: 'list' },
    },
    {
      path: '/links',
      component: () => import('./pages/DatasetLinkPage.vue'),
    },
    {
      path: '/catalog/datasets',
      component: () => import('./pages/CatalogPickPage.vue'),
      name: CatalogPage.PICK,
    },
    {
      path: '/catalog/datasets/:catalogDatasetId',
      component: () => import('./pages/CatalogDatasetPage.vue'),
      name: CatalogPage.TABLE,
      meta: { page: 'list' },
    },
    {
      path: '/catalog/datasets/:catalogDatasetId/records/:recordId',
      component: () => import('./pages/CatalogRecordPage.vue'),
      name: CatalogPage.RECORD,
      meta: { page: 'record' },
    },
    {
      path: '/charts',
      component: () => import('./pages/ChartsPage.vue'),
      name: ChartsPageName,
    },
    {
      path: '/',
      component: () => import('./pages/HomePage.vue'),
      name: HomePageName,
    },
    // Fake data and fixed strings: it must not reach a production build
    ...(import.meta.env.DEV
      ? [
          {
            path: '/chart-preview',
            component: () => import('./pages/ChartPreviewPage.vue'),
            name: 'ChartPreviewPage',
          },
        ]
      : []),
    {
      // Old catalogue links carry a MetaData id, which is an alias of a
      // catalog collection
      path: '/dataset-overview/:id',
      meta: { leavesApp: true },
      beforeEnter: (to) => {
        window.location.assign(catalogCollectionUrl(String(to.params.id)));
        return false;
      },
      component: () => import('./pages/HomePage.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      meta: { catchAll: true },
      redirect: '/',
    },
  ],
});

router.beforeEach(
  createLegacyRouteGuard({
    table: DatasetPage.TABLE,
    detail: DatasetPage.DETAIL,
    others: new Set([DatasetPage.EDIT, DatasetPage.NEW, DatasetPage.RAW]),
  })
);
