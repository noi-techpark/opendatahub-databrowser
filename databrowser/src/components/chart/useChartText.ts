// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useI18n } from 'vue-i18n';

/**
 * The messages of `components.chart`, read the way the design system's charts
 * fill them: every named placeholder is left as `{name}` for the chart to
 * fill.
 */
export const useChartText = () => {
  const { t, locale } = useI18n();

  const message = (key: string, ...placeholders: string[]) =>
    t(
      `components.chart.${key}`,
      Object.fromEntries(placeholders.map((name) => [name, `{${name}}`]))
    );

  return { message, locale };
};
