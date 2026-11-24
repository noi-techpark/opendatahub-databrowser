// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { defineConfig } from 'vite';

const root = path.resolve(
  import.meta.dirname,
  'src/webcomponents/opendatahub-map'
);
const outDir = path.resolve(
  import.meta.dirname,
  'dist-webcomponent/opendatahub-map'
);

// Builds the <opendatahub-map> and <opendatahub-databrowser-map> web components apart from the application.
//   default:       opendatahub-map.js, one file with Vue and maplibre-gl inside, for CDNs and the store
//   --mode module: opendatahub-map.es.js, an ES module with vue and maplibre-gl left to the host
export default defineConfig(({ command, mode }) => {
  const bundled = mode !== 'module';
  return {
    root,
    // The demo page borrows the application's fonts; the build ships none.
    publicDir:
      command === 'serve' ? path.resolve(import.meta.dirname, 'public') : false,
    plugins: [
      vue({
        features: { customElement: true },
        template: {
          compilerOptions: {
            isCustomElement: (tag) => tag === 'opendatahub-map',
          },
        },
      }),
      tailwindcss(),
    ],
    define: bundled ? { 'process.env.NODE_ENV': '"production"' } : {},
    server: {
      port: 5174,
      strictPort: true,
      proxy: {
        '/v1': 'http://localhost:8000',
        '/tiles': 'http://localhost:8000',
      },
    },
    build: {
      outDir,
      emptyOutDir: bundled,
      sourcemap: true,
      lib: bundled
        ? {
            entry: path.resolve(root, 'main.ts'),
            formats: ['iife'],
            name: 'OpenDataHubMap',
            fileName: () => 'opendatahub-map.js',
          }
        : {
            entry: path.resolve(root, 'index.ts'),
            formats: ['es'],
            fileName: () => 'opendatahub-map.es.js',
          },
      rollupOptions: bundled
        ? {}
        : { external: ['vue', 'maplibre-gl', /^maplibre-gl\//] },
    },
  };
});
