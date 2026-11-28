// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useI18n } from 'vue-i18n';
import type { Translate } from './labels';

/** The chart's translator, the form the label helpers take, and its locale. */
export const useChartText = () => {
  const { t: translate, locale } = useI18n();
  const t: Translate = (key, named) => translate(key, named);
  return { t, translate, locale };
};
