// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useI18n } from 'vue-i18n';
import { periodParts } from '../seriesInfo';

// Seconds between two values in words: "5 min"
export const usePeriodText = () => {
  const { t } = useI18n();
  return (seconds: number) => {
    const { count, unit } = periodParts(seconds);
    return t(`timeseries.period.${unit}`, { count });
  };
};
