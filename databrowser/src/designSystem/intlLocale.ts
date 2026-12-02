// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

/**
 * The locale design-system components format dates with. The databrowser's
 * English is European: day before month, weeks from Monday.
 */
export function useIntlLocale() {
  const { locale } = useI18n();
  return computed(() => (locale.value === 'en' ? 'en-GB' : locale.value));
}
