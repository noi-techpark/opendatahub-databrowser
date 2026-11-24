// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { MaybeRef, computed, ref, toValue, watch } from 'vue';
import { toError } from '../../../utils/convertError';
import { ViewResolution } from '../registry/types';
import { DatasetConfig } from '../types';
import { loadDatasetConfig } from './datasetConfigLoader';
import { providerForGeneratedDatasetConfig } from './loadGeneratedConfig';

/**
 * The registry has no authored view for a distribution. It is an explicit
 * state, the user may pick the generated view from there.
 */
export class NoViewConfiguredError extends Error {
  constructor(public readonly key: string) {
    super(`No view configured for ${key}`);
  }
}

export type BaseChoice = 'authored' | 'generated';

export interface ResolveDatasetConfigParams {
  baseChoice: BaseChoice;
  domain: string | undefined;
  path: string[] | undefined;
  // Set for catalog routes: the registry resolution of the distribution
  resolution?: ViewResolution;
}

export const resolveDatasetConfig = async ({
  baseChoice,
  domain,
  path,
  resolution,
}: ResolveDatasetConfigParams): Promise<DatasetConfig | undefined> => {
  if (domain == null || path == null) {
    console.group('Could not resolve data config: missing parameters');
    console.debug('Domain', domain);
    console.debug('Path params', path);
    console.groupEnd();
    return;
  }

  if (baseChoice === 'generated') {
    return await providerForGeneratedDatasetConfig.loadDatasetConfig(
      domain,
      path
    );
  }

  // Catalog route: only the registry decides, there is no path pattern lookup
  // and no fallback
  if (resolution != null) {
    if (resolution.level === 'none') {
      throw new NoViewConfiguredError(resolution.key);
    }
    return resolution.config;
  }

  // Legacy path route that no catalog distribution matches
  return await loadDatasetConfig('embedded', domain, path);
};

export const useResolveDatasetConfig = (
  params: MaybeRef<
    // undefined while the catalog resolution of the route is not known yet
    ResolveDatasetConfigParams | undefined
  >
) => {
  const isResolving = ref(false);
  const datasetConfig = ref<DatasetConfig>();
  const isError = ref(false);
  const error = ref<Error>();

  // The path is an array and therefore a reference type. Comparing its
  // content avoids resolving again when only the reference changes
  const paramsKey = computed(() => {
    const value = toValue(params);
    return value == null
      ? undefined
      : [
          value.baseChoice,
          value.domain,
          value.path?.join('/'),
          value.resolution?.key,
          value.resolution?.level,
        ].join('|');
  });

  watch(
    paramsKey,
    async () => {
      const value = toValue(params);
      isError.value = false;
      error.value = undefined;

      if (value == null) {
        isResolving.value = true;
        datasetConfig.value = undefined;
        return;
      }

      isResolving.value = true;
      try {
        datasetConfig.value = await resolveDatasetConfig(value);
      } catch (err) {
        datasetConfig.value = undefined;
        isError.value = true;
        error.value = toError(err);
        if (!(err instanceof NoViewConfiguredError)) {
          console.error(err);
        }
      }
      isResolving.value = false;
    },
    { immediate: true }
  );

  return {
    isResolving,
    isError,
    datasetConfig,
    error,
  };
};
