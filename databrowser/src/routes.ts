// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createRouter, createWebHistory } from 'vue-router';
import { catalogDatasetUrl } from './domain/catalog/catalogApi';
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
    },
    {
      path: '/dataset/edit/:domain/:pathSegments+/:id',
      component: () => import('./pages/datasets/DatasetEditPage.vue'),
      name: DatasetPage.EDIT,
    },
    {
      path: '/dataset/new/:domain/:pathSegments+',
      component: () => import('./pages/datasets/DatasetNewPage.vue'),
      name: DatasetPage.NEW,
    },
    {
      path: '/dataset/raw/:domain/:pathSegments+/:id',
      component: () => import('./pages/datasets/DatasetRawPage.vue'),
      name: DatasetPage.RAW,
    },
    {
      path: '/dataset/table/:domain/:pathSegments+',
      component: () => import('./pages/datasets/DatasetTablePage.vue'),
      name: DatasetPage.TABLE,
    },
    {
      path: '/links',
      component: () => import('./pages/DatasetLinkPage.vue'),
    },
    {
      path: '/catalog/distributions',
      component: () => import('./pages/CatalogPickPage.vue'),
      name: CatalogPage.PICK,
    },
    {
      path: '/catalog/distributions/:distributionId',
      component: () => import('./pages/CatalogDistributionPage.vue'),
      name: CatalogPage.TABLE,
    },
    {
      path: '/catalog/distributions/:distributionId/records/:recordId',
      component: () => import('./pages/CatalogRecordPage.vue'),
      name: CatalogPage.RECORD,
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
      // catalog dataset
      path: '/dataset-overview/:id',
      meta: { leavesApp: true },
      beforeEnter: (to) => {
        window.location.assign(catalogDatasetUrl(String(to.params.id)));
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
