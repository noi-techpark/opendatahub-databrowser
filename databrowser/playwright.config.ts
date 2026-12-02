// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import { defineConfig, devices } from '@playwright/test';

// Real-browser tests of the built app (npm run build-only first), served by
// vite preview with every API mocked (e2e/support/mockApis.ts). They check
// what jsdom cannot: layout, scrolling and what overflows where
const port = Number(process.env.BROWSER_TEST_PORT || 4173);

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 2,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${port}`,
  },
  webServer: {
    command: `vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
