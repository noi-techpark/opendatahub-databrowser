// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

/// <reference types="vite/client" />

interface ImportMetaEnv extends Readonly<
  Record<string, string | boolean | undefined>
> {
  readonly VITE_APP_KEYCLOAK_URL: string;
  readonly VITE_APP_KEYCLOAK_REALM: string;
  readonly VITE_APP_KEYCLOAK_CLIENT_ID: string;
  readonly VITE_APP_KEYCLOAK_REDIRECT_URI: string;
  readonly VITE_APP_IMAGE_UPLOAD_URL: string;
  readonly VITE_APP_FILE_UPLOAD_URL: string;
  readonly VITE_APP_ODH_LOOKUP_BASE_URL: string;
  readonly VITE_APP_ENV_BADGE: string;
  readonly VITE_APP_MAP_STYLE_URL: string;
  readonly VITE_APP_CANONICAL_ORIGIN?: string;
  readonly VITE_APP_CATALOG_API_URL: string;
  readonly VITE_APP_CATALOG_TOOL_ID?: string;
  readonly VITE_APP_DISCOVERY_URL: string;
  readonly VITE_APP_QUERIFY_URL?: string;
  readonly VITE_APP_CONSOLE_URL?: string;
  readonly VITE_APP_DATA_API_AUTH?: string;
  readonly VITE_APP_MOBILITY_API_URL: string;
  readonly VITE_APP_WEBSITE_URL: string;
  readonly VITE_APP_HELP_EMAIL?: string;
  readonly VITE_APP_TOUR?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
