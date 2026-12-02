// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { fileURLToPath } from 'node:url';
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    resolve: {
      // The page harness (src/pages/__fixtures__/catalogPages.ts) installs the
      // cells by this path to mount routes as main.ts does; main.ts installs
      // every module's cells and row actions, so the harness gets them too. The
      // alias goes when the frozen harness imports '@/appExtensions' itself
      alias: [
        {
          find: /^@\/domain\/cellComponents\/plugins\/registerCellComponents$/,
          replacement: fileURLToPath(
            new URL('./src/appExtensions.ts', import.meta.url)
          ),
        },
      ],
    },
    test: {
      environment: 'happy-dom',
      setupFiles: ['./src/test/viewerLookup.setup.ts'],
      // A cached module keeps the import.meta.glob of the run that cached it,
      // so a new viewer folder went unseen
      fsModuleCache: false,
      // Tests must not depend on a local .env file
      env: {
        VITE_APP_ODH_LOOKUP_BASE_URL: 'https://tourism.api.opendatahub.com',
        VITE_APP_CATALOG_API_URL: 'https://catalog.opendatahub.com/v1',
        VITE_APP_DISCOVERY_URL: 'https://discovery.opendatahub.com',
        VITE_APP_MOBILITY_API_URL: 'https://mobility.api.opendatahub.com',
        VITE_APP_WEBSITE_URL: 'https://opendatahub.com',
      },
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
        exclude: [
          ...configDefaults.coverage.exclude!,
          'src/**/*.vue',
          'src/**/*.d.ts',
          'src/config/**',
        ],
      },
    },
  })
);
