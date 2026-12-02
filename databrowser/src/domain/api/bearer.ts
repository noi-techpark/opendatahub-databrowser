// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios, {
  AxiosHeaders,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';

/** Where the token of a request comes from; null sends none. */
export interface BearerSource {
  // A token valid for a while yet, renewed first if it is about to expire
  token: () => Promise<string | null>;
  // A token renewed now, after an API refused the one it was sent
  renewed: () => Promise<string | null>;
}

type BearerConfig = InternalAxiosRequestConfig & { bearerRetried?: boolean };

const originOf = (config: InternalAxiosRequestConfig): string | undefined => {
  try {
    return new URL(config.url ?? '', config.baseURL ?? window.location.href)
      .origin;
  } catch {
    return undefined;
  }
};

const withToken = (
  config: InternalAxiosRequestConfig,
  token: string | null
) => {
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  else config.headers.delete('Authorization');
  return config;
};

/**
 * Requests of the client to one of the origins carry the token of the source.
 * A 401 to a request that carried one is asked once more with a renewed
 * token, as a token can expire between its renewal and its arrival.
 */
export const withBearer = (
  client: AxiosInstance,
  origins: readonly string[],
  source: BearerSource
): AxiosInstance => {
  const trusted = new Set(origins);
  const carries = (config: InternalAxiosRequestConfig) => {
    const origin = originOf(config);
    return origin != null && trusted.has(origin);
  };

  client.interceptors.request.use(async (config: BearerConfig) =>
    carries(config) && !config.bearerRetried
      ? withToken(config, await source.token())
      : config
  );

  client.interceptors.response.use(undefined, async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      throw error;
    }
    const config = error.config as BearerConfig | undefined;
    if (
      config == null ||
      config.bearerRetried ||
      !config.headers.has('Authorization') ||
      !carries(config)
    ) {
      throw error;
    }
    const retry: BearerConfig = {
      ...config,
      headers: AxiosHeaders.from(config.headers),
      bearerRetried: true,
    };
    return client.request(withToken(retry, await source.renewed()));
  });

  return client;
};
