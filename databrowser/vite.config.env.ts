// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import type { Plugin } from 'vite';

// The origins a build bakes in for the services it calls and links to. Each
// differs per environment and has no default, so a testing build can never
// fall back to production
export const environmentVariables = [
  'VITE_APP_ODH_LOOKUP_BASE_URL',
  'VITE_APP_CATALOG_API_URL',
  'VITE_APP_DISCOVERY_URL',
  'VITE_APP_MOBILITY_API_URL',
  'VITE_APP_WEBSITE_URL',
] as const;

export const missingVariables = (
  env: Record<string, string | undefined>
): string[] => environmentVariables.filter((name) => !env[name]?.trim());

export const requiredEnvironment = (): Plugin => ({
  name: 'required-environment',
  apply: 'build',
  configResolved(config) {
    const missing = missingVariables(config.env);
    if (missing.length > 0) {
      throw new Error(
        `The build needs the origins of its environment: set ${missing.join(', ')}`
      );
    }
  },
});
