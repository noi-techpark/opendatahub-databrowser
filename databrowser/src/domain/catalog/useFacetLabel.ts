// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useI18n } from 'vue-i18n';
import { facetSpec, type Facet } from './chooseData';

/** How a value of a facet is named; one without a message by itself. */
export const useFacetLabel = () => {
  const { t, te } = useI18n();
  return (facet: Facet, value: string): string => {
    const key = facetSpec(facet).labelKey?.(value);
    return key != null && te(key) ? t(key) : value;
  };
};
