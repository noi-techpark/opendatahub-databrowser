// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useI18n } from 'vue-i18n';
import type { Facet } from '../chooseData';

/** How a value of a facet is named; a provider by its own name. */
export const useFacetLabel = () => {
  const { t, te } = useI18n();
  const keyOf: Record<Facet, ((value: string) => string) | undefined> = {
    category: (value) => `home.categories.${value}`,
    nature: (value) => `catalog.picker.nature.${value}`,
    format: (value) => `catalog.choose.format.${value}`,
    provider: undefined,
  };
  return (facet: Facet, value: string): string => {
    const key = keyOf[facet]?.(value);
    return key != null && te(key) ? t(key) : value;
  };
};
