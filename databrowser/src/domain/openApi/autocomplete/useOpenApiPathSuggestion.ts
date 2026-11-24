// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { ref } from 'vue';
import { useDatasetBaseInfoStore } from '../../datasets/config/store/datasetBaseInfoStore';
import { useOpenApi } from '../store/openApi';
import { AutocompleteGenerator } from './openApiAutocompleteGenerator';

export const useOpenApiPathSuggestion = () => {
  const { datasetDomain, datasetPath } = storeToRefs(useDatasetBaseInfoStore());

  const apiDomain =
    datasetDomain.value === 'tourism' || datasetDomain.value === 'mobility'
      ? datasetDomain.value
      : undefined;

  const joinedPathSegments = `/${datasetPath.value?.join('/')}`;
  const path =
    apiDomain === 'tourism' ? `${joinedPathSegments}/{id}` : joinedPathSegments;

  let generator: AutocompleteGenerator | null = null;
  if (apiDomain != null) {
    useOpenApi()
      .loadDocument(apiDomain)
      .then((openApiSpec) => {
        generator = new AutocompleteGenerator(openApiSpec, path);
      });
  }

  const suggestions = ref<string[]>();

  const updateSuggestionTerm = (input: string) => {
    if (!generator) {
      console.error('Autocomplete generator is not initialized');
      return;
    }

    suggestions.value = generator.generateSuggestions(input);
  };

  return {
    suggestions,
    updateSuggestionTerm,
  };
};
