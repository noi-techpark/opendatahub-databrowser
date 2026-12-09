// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import CookieConsent from 'vue-cookieconsent';
import App from './App.vue';
import { consentOptions } from './cookieconsent/consentOptions';
import './cookieconsent/cookieconsent.css';
import { consoleUrl, discoveryUrl } from './config/utils';
import { configureDesignSystemMap } from './designSystem/configureMap';
import { signIn } from './domain/auth/keycloak';
import appExtensions from './appExtensions';
import { setupI18n } from './i18n';
import './index.css';
import { router } from './routes';
import { tourRunnerKey } from './domain/tour/tourRunner';
import '@/domain/datasets/jsonEditor/monacoInit';
import { createHead } from '@unhead/vue/client';

const isProduction = process.env.NODE_ENV !== 'development';

configureDesignSystemMap();

const app = createApp(App);
// Enable performance measurement in development mode
app.config.performance = !isProduction;

// Add Vue router
app.use(router);

// Add pinia store
app.use(createPinia());

app.use(createHead());

// Add TanStack query client (see https://tanstack.com/query/latest)
app.use(VueQueryPlugin);

// Register the cells and row actions of every module for dynamic rendering
app.use(appExtensions);

// Add cookie-banner
app.use(CookieConsent, consentOptions);

// Load i18n translation asynchronously
const i18nPromise = setupI18n({
  locale: 'en',
  warnHtmlMessage: false,
});

// The tour's steps and texts load only in a build with tours
// Read here, not through config: a build without tours then drops the chunks
const tourPromise =
  import.meta.env.VITE_APP_TOUR === 'true'
    ? import('./domain/tour/databrowserTour').then(
        ({ createDatabrowserTour }) => {
          app.provide(
            tourRunnerKey,
            createDatabrowserTour(router, {
              discovery: discoveryUrl,
              console: consoleUrl,
            })
          );
        }
      )
    : undefined;

// Wait for async initialization parts to be ready before mounting the app
Promise.all([i18nPromise, tourPromise]).then(([i18n]) => {
  // Use translations
  app.use(i18n);

  // Mount the app
  app.mount('#app');

  // Never rejects: an unreachable Keycloak leaves the app anonymous
  signIn.init();
});
